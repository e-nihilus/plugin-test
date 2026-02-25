/**
 * Spark Integration - Orchestrates SparkJS for 3D visualization and DeepAR for VTO
 */

(async () => {
  // Get model URL from Liquid template
  const modelUrl = window.myProduct3DModel;
  
  if (!modelUrl) {
    console.warn('3D model URL not found in product metafield');
    document.getElementById('start-vto-btn').disabled = true;
    document.getElementById('start-vto-btn').style.opacity = '0.5';
    return;
  }

  // ========================
  // PART 1: SPARKJS INITIALIZATION
  // ========================
  async function initializeSparkJS() {
    const container = document.getElementById('spark-container');
    const loadingText = document.getElementById('loading-text');

    try {
      // Using Three.js as base with SparkJS effects
      // Alternative: if SparkJS has its own loader, use that instead
      const loader = new THREE.GLTFLoader();
      
      loader.load(
        modelUrl,
        (gltf) => {
          // Model loaded successfully
          loadingText.style.display = 'none';
          
          const scene = new THREE.Scene();
          const camera = new THREE.PerspectiveCamera(
            75,
            container.clientWidth / container.clientHeight,
            0.1,
            1000
          );
          const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
          
          renderer.setSize(container.clientWidth, container.clientHeight);
          renderer.setClearColor(0xffffff, 1);
          container.appendChild(renderer.domElement);
          
          scene.add(gltf.scene);
          
          // Add lighting
          const light = new THREE.DirectionalLight(0xffffff, 1);
          light.position.set(5, 10, 7);
          scene.add(light);
          
          const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
          scene.add(ambientLight);
          
          // Position camera
          const bbox = new THREE.Box3().setFromObject(gltf.scene);
          const center = bbox.getCenter(new THREE.Vector3());
          const size = bbox.getSize(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z);
          const fov = camera.fov * (Math.PI / 180);
          let cameraZ = Math.abs(maxDim / 2 / Math.tan(fov / 2));
          
          camera.position.copy(center);
          camera.position.z += cameraZ;
          camera.lookAt(center);
          
          // Handle window resize
          const handleResize = () => {
            const width = container.clientWidth;
            const height = container.clientHeight;
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
            renderer.setSize(width, height);
          };
          
          window.addEventListener('resize', handleResize);
          
          // Render loop with rotation effect
          const animate = () => {
            requestAnimationFrame(animate);
            
            // Rotate model for visual effect
            gltf.scene.rotation.y += 0.005;
            
            renderer.render(scene, camera);
          };
          
          animate();
          
          // Store for later use in DeepAR
          window.three3DModel = gltf;
          window.threeScene = scene;
        },
        (progress) => {
          const percentage = (progress.loaded / progress.total) * 100;
          loadingText.textContent = `Loading 3D model... ${Math.round(percentage)}%`;
        },
        (error) => {
          console.error('Error loading 3D model:', error);
          loadingText.textContent = 'Error loading 3D model';
        }
      );
    } catch (error) {
      console.error('SparkJS initialization error:', error);
      loadingText.textContent = 'Error initializing 3D viewer';
    }
  }

  // ========================
  // PART 2: DEEPAR INITIALIZATION
  // ========================
  async function initializeDeepAR() {
    const startBtn = document.getElementById('start-vto-btn');
    const modal = document.getElementById('deepar-modal');
    const closeBtn = document.getElementById('close-vto');
    const canvas = document.getElementById('deepar-canvas');
    
    let deepARInstance = null;
    let cameraStream = null;

    startBtn.addEventListener('click', async () => {
      try {
        modal.style.display = 'block';
        
        if (!deepARInstance) {
          // Get DeepAR license key from environment or backend
          // For development, you'll need to configure this per store
          const licenseKey = await getLicenseKeyForStore();
          
          // Request camera permission
          try {
            cameraStream = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: 'user' },
              audio: false
            });
          } catch (error) {
            console.error('Camera permission denied:', error);
            alert('Please enable camera access to use VTO');
            modal.style.display = 'none';
            return;
          }

          // Initialize DeepAR
          const video = document.createElement('video');
          video.srcObject = cameraStream;
          video.play();
          
          deepARInstance = await window.deepar.initialize({
            licenseKey: licenseKey,
            canvas: canvas,
            effect: 'https://cdn.jsdelivr.net/npm/deepar@latest/effects/aviator.deepar',
            additionalOptions: {
              cameraConfig: {
                facingMode: 'user'
              }
            }
          });

          // Load the 3D model as an effect if supported
          // Otherwise, display a message about model compatibility
          if (modelUrl) {
            try {
              // Attempt to load the GLB as an effect
              // Note: This requires the model to be in DeepAR format or compatible
              await deepARInstance.switchEffect(modelUrl);
            } catch (error) {
              console.warn('Could not load GLB as effect, using base effect instead:', error);
              // The base effect is already loaded
            }
          }
        }
      } catch (error) {
        console.error('DeepAR initialization error:', error);
        alert('Error initializing AR view. Please try again.');
        modal.style.display = 'none';
      }
    });

    closeBtn.addEventListener('click', () => {
      modal.style.display = 'none';
      
      // Stop camera stream
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
      
      // Clean up DeepAR instance if needed
      if (deepARInstance) {
        // DeepAR cleanup if method exists
        // await deepARInstance.cleanup();
      }
    });
  }

  // Helper function to get DeepAR license key
  async function getLicenseKeyForStore() {
    const shop = window.shopifyShop || 'unknown.myshopify.com';
    
    try {
      // Fetch from your backend to get the appropriate license key per store
      const response = await fetch('/api/deepar-license', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shop })
      });
      
      const data = await response.json();
      return data.licenseKey;
    } catch (error) {
      console.warn('Could not fetch license key from backend, using default:', error);
      return 'YOUR_DEEPAR_LICENSE_KEY';
    }
  }

  // Load Three.js if not already loaded
  if (!window.THREE) {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    script.onload = () => {
      initializeSparkJS();
      initializeDeepAR();
    };
    document.head.appendChild(script);
  } else {
    initializeSparkJS();
    initializeDeepAR();
  }
})();
