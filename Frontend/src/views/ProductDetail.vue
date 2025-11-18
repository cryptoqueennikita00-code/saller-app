<template>
  <div class="product-detail-page">
    <div class="container">
      <!-- Breadcrumb -->
      <nav class="breadcrumb" v-if="product">
        <router-link to="/products">Products</router-link>
        <span class="separator">/</span>
        <span>{{ product.category }}</span>
        <span class="separator">/</span>
        <span>{{ product.name }}</span>
      </nav>

      <!-- Loading State -->
      <div v-if="loading" class="loading-state">
        <div class="loading-spinner"></div>
        <p>Loading product...</p>
      </div>

      <!-- Error State -->
      <div v-else-if="error" class="error-state">
        <h2>Product Not Found</h2>
        <p>{{ error }}</p>
        <router-link to="/products" class="btn btn-primary">
          Back to Products
        </router-link>
      </div>

      <!-- Product Detail -->
      <div v-else-if="product" class="product-detail">
        <!-- Product Images and Main Info -->
        <div class="product-main">
          <!-- Image Gallery -->
          <div class="image-gallery">
            <div class="main-image">
              <img 
                :src="getImageUrl(selectedImage)" 
                :alt="product.name"
                @error="handleImageError"
              />
            </div>
            <div class="image-thumbnails" v-if="product.images && product.images.length > 1">
              <div 
                v-for="(image, index) in product.images" 
                :key="index"
                class="thumbnail"
                :class="{ active: selectedImageIndex === index }"
                @click="selectImage(index)"
              >
                <img :src="getImageUrl(image)" :alt="`${product.name} ${index + 1}`" />
              </div>
            </div>
          </div>

          <!-- Product Info -->
          <div class="product-info">
            <h1 class="product-title">{{ product.name }}</h1>
            <p class="product-category">{{ product.category }}</p>
            
            <!-- Price Display -->
            <div class="price-section">
              <span class="current-price">₦{{ product.price?.toLocaleString() }}</span>
              <span v-if="product.originalPrice" class="original-price">
                ₦{{ product.originalPrice?.toLocaleString() }}
              </span>
              <span v-if="product.isFree" class="free-badge">FREE</span>
            </div>

            <!-- Stock Status -->
            <div class="stock-status" :class="{ 'low-stock': product.stock < 10 }">
              {{ product.stock > 0 ? `${product.stock} in stock` : 'Out of stock' }}
            </div>

            <!-- Color Selection -->
            <div class="color-selection" v-if="availableColors.length > 0">
              <h3>Select Color:</h3>
              <div class="color-options">
                <div
                  v-for="color in availableColors"
                  :key="color"
                  class="color-option"
                  :class="{ 
                    selected: selectedColor === color,
                    unavailable: !isColorAvailable(color)
                  }"
                  :style="{ backgroundColor: getColorCode(color) }"
                  @click="selectColor(color)"
                  :title="color"
                >
                  <span class="color-name">{{ color }}</span>
                  <span v-if="!isColorAvailable(color)" class="unavailable-badge">Out of stock</span>
                </div>
              </div>
            </div>

            <!-- Size Selection -->
            <div class="size-selection" v-if="availableSizes.length > 0">
              <h3>Select Size:</h3>
              <div class="size-options">
                <div
                  v-for="size in availableSizes"
                  :key="size"
                  class="size-option"
                  :class="{ 
                    selected: selectedSize === size,
                    unavailable: !isSizeAvailable(size)
                  }"
                  @click="selectSize(size)"
                >
                  {{ size }}
                </div>
              </div>
            </div>

            <!-- Quantity and Add to Cart -->
            <div class="purchase-section">
              <div class="quantity-selector">
                <label for="quantity">Quantity:</label>
                <div class="quantity-controls">
                  <button 
                    @click="decreaseQuantity" 
                    :disabled="quantity <= 1"
                    class="quantity-btn"
                  >
                    -
                  </button>
                  <input
                    id="quantity"
                    type="number"
                    v-model.number="quantity"
                    min="1"
                    :max="maxQuantity"
                    class="quantity-input"
                  />
                  <button 
                    @click="increaseQuantity" 
                    :disabled="quantity >= maxQuantity"
                    class="quantity-btn"
                  >
                    +
                  </button>
                </div>
              </div>

              <button
                @click="addToCart"
                :disabled="!canAddToCart"
                class="add-to-cart-btn"
                :class="{ 'disabled': !canAddToCart }"
              >
                {{ addToCartText }}
              </button>
            </div>

            <!-- Product Description -->
            <div class="product-description">
              <h3>Description</h3>
              <p>{{ product.description }}</p>
            </div>
          </div>
        </div>

        <!-- Recommendations Section -->
        <div class="recommendations-section" v-if="recommendations.length > 0">
          <h2>You Might Also Like</h2>
          <div class="recommendations-grid">
            <div
              v-for="recommended in recommendations"
              :key="recommended._id"
              class="recommendation-card"
              @click="viewProduct(recommended)"
            >
              <div class="recommendation-image">
                <img 
                  v-if="recommended.images && recommended.images.length > 0" 
                  :src="getImageUrl(recommended.images[0])" 
                  :alt="recommended.name"
                />
                <div v-else class="no-image">No Image</div>
              </div>
              <div class="recommendation-info">
                <h4>{{ recommended.name }}</h4>
                <p class="recommendation-price">₦{{ recommended.price?.toLocaleString() }}</p>
                <p class="recommendation-category">{{ recommended.category }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Product not found -->
      <div v-else class="error-state">
        <h2>Product Not Found</h2>
        <p>The product you're looking for doesn't exist.</p>
        <router-link to="/products" class="btn btn-primary">
          Back to Products
        </router-link>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import axios from 'axios';

export default {
  name: 'ProductDetail',
  setup() {
    const route = useRoute();
    const router = useRouter();
    
    const product = ref(null);
    const loading = ref(true);
    const error = ref('');
    const selectedImageIndex = ref(0);
    const selectedColor = ref('');
    const selectedSize = ref('');
    const quantity = ref(1);
    const recommendations = ref([]);

    // Load product details
    const loadProduct = async () => {
      try {
        loading.value = true;
        error.value = '';
        const productId = route.params.id;
        
        console.log('Loading product with ID:', productId);
        
        const response = await axios.get(`http://localhost:5000/api/products/${productId}`);
        
        if (response.data.status === 'success') {
          product.value = response.data.data;
          console.log('Product loaded successfully:', product.value);
        } else {
          throw new Error(response.data.message || 'Failed to load product');
        }
        
      } catch (err) {
        console.error('Error loading product:', err);
        if (err.response?.status === 404) {
          error.value = 'Product not found';
        } else if (err.response?.status === 400) {
          error.value = 'Invalid product ID';
        } else {
          error.value = err.response?.data?.message || 'Failed to load product. Please try again.';
        }
      } finally {
        loading.value = false;
      }
    };

    // Color and size availability
    const availableColors = computed(() => {
      if (!product.value || !product.value.variants) return [];
      const colors = product.value.variants.map(v => v.color).filter(Boolean);
      return [...new Set(colors)];
    });

    const availableSizes = computed(() => {
      if (!product.value || !product.value.variants) return [];
      const sizes = product.value.variants.map(v => v.size).filter(Boolean);
      return [...new Set(sizes)];
    });

    const isColorAvailable = (color) => {
      if (!product.value || !product.value.variants) return true;
      const variant = product.value.variants.find(v => v.color === color);
      return variant ? variant.stock > 0 : true;
    };

    const isSizeAvailable = (size) => {
      if (!product.value || !product.value.variants) return true;
      const variant = product.value.variants.find(v => v.size === size);
      return variant ? variant.stock > 0 : true;
    };

    const maxQuantity = computed(() => {
      if (!product.value) return 1;
      
      // If we have variants, check selected variant stock
      if (selectedColor.value && product.value.variants) {
        const variant = product.value.variants.find(v => 
          v.color === selectedColor.value && 
          (!selectedSize.value || v.size === selectedSize.value)
        );
        if (variant) return Math.min(variant.stock, product.value.stock);
      }
      
      return product.value.stock || 1;
    });

    const canAddToCart = computed(() => {
      return product.value && product.value.stock > 0 && 
             (!selectedColor.value || isColorAvailable(selectedColor.value)) &&
             (!selectedSize.value || isSizeAvailable(selectedSize.value));
    });

    const addToCartText = computed(() => {
      if (!product.value) return 'Add to Cart';
      if (product.value.stock <= 0) return 'Out of Stock';
      if (selectedColor.value && !isColorAvailable(selectedColor.value)) return 'Color Unavailable';
      if (selectedSize.value && !isSizeAvailable(selectedSize.value)) return 'Size Unavailable';
      return 'Add to Cart';
    });

    const selectedImage = computed(() => {
      if (!product.value || !product.value.images || product.value.images.length === 0) return '';
      return product.value.images[selectedImageIndex.value];
    });

    // Methods
    const selectImage = (index) => {
      selectedImageIndex.value = index;
    };

    const selectColor = (color) => {
      if (isColorAvailable(color)) {
        selectedColor.value = color;
      }
    };

    const selectSize = (size) => {
      if (isSizeAvailable(size)) {
        selectedSize.value = size;
      }
    };

    const increaseQuantity = () => {
      if (quantity.value < maxQuantity.value) {
        quantity.value++;
      }
    };

    const decreaseQuantity = () => {
      if (quantity.value > 1) {
        quantity.value--;
      }
    };

    const addToCart = () => {
      if (!product.value) {
        alert('Product data not available');
        return;
      }

      try {
        const cart = JSON.parse(localStorage.getItem('cart') || '[]');
        
        // Create clean product data
        const cleanProduct = {
          _id: product.value._id,
          name: product.value.name,
          price: product.value.price,
          category: product.value.category,
          stock: product.value.stock,
          images: product.value.images || [],
          description: product.value.description,
          isFree: product.value.isFree || false
        };

        // Find existing item
        const existingItemIndex = cart.findIndex(item => 
          item.product._id === cleanProduct._id &&
          item.color === selectedColor.value &&
          item.size === selectedSize.value
        );

        if (existingItemIndex > -1) {
          cart[existingItemIndex].quantity += quantity.value;
        } else {
          cart.push({
            product: cleanProduct,
            quantity: quantity.value,
            color: selectedColor.value,
            size: selectedSize.value,
            selectedImage: selectedImage.value
          });
        }

        localStorage.setItem('cart', JSON.stringify(cart));
        alert(`✅ ${quantity.value} ${cleanProduct.name} added to cart!`);
        quantity.value = 1;

      } catch (error) {
        console.error('Error adding to cart:', error);
        alert('❌ Failed to add product to cart');
      }
    };

    const viewProduct = (product) => {
      if (product && product._id) {
        router.push(`/product/${product._id}`);
      }
    };

    const getImageUrl = (imagePath) => {
      if (!imagePath) return '/placeholder-image.jpg';
      return `http://localhost:5000/uploads/${imagePath}`;
    };

    const handleImageError = (event) => {
      event.target.src = '/placeholder-image.jpg';
    };

    const getColorCode = (colorName) => {
      const colorMap = {
        'red': '#ff0000', 'blue': '#0000ff', 'green': '#008000',
        'black': '#000000', 'white': '#ffffff', 'yellow': '#ffff00',
        'purple': '#800080', 'pink': '#ffc0cb', 'orange': '#ffa500',
        'gray': '#808080', 'brown': '#a52a2a', 'navy': '#000080'
      };
      return colorMap[colorName?.toLowerCase()] || '#cccccc';
    };

    // Watch for route changes
    watch(() => route.params.id, loadProduct);

    onMounted(() => {
      loadProduct();
    });

    return {
      product,
      loading,
      error,
      selectedImageIndex,
      selectedColor,
      selectedSize,
      quantity,
      recommendations,
      availableColors,
      availableSizes,
      maxQuantity,
      canAddToCart,
      addToCartText,
      selectedImage,
      selectImage,
      selectColor,
      selectSize,
      increaseQuantity,
      decreaseQuantity,
      addToCart,
      viewProduct,
      getImageUrl,
      handleImageError,
      getColorCode,
      isColorAvailable,
      isSizeAvailable
    };
  }
}
</script>

<style scoped>
/* Your existing CSS styles */
.product-detail-page {
  padding: 2rem 0;
  background: #f8f9fa;
  min-height: 100vh;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

.loading-state, .error-state {
  text-align: center;
  padding: 4rem 2rem;
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #3498db;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 1rem;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.product-detail-page {
  padding: 2rem 0;
  background: #f8f9fa;
  min-height: 100vh;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 2rem;
  font-size: 0.9rem;
  color: #7f8c8d;
}

.breadcrumb a {
  color: #3498db;
  text-decoration: none;
}

.breadcrumb a:hover {
  text-decoration: underline;
}

.separator {
  color: #bdc3c7;
}

.product-main {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 3rem;
  margin-bottom: 4rem;
  background: white;
  padding: 2rem;
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
}

/* Image Gallery */
.image-gallery {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.main-image {
  width: 100%;
  height: 400px;
  border-radius: 8px;
  overflow: hidden;
  background: #f8f9fa;
}

.main-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.image-thumbnails {
  display: flex;
  gap: 0.5rem;
  overflow-x: auto;
}

.thumbnail {
  width: 80px;
  height: 80px;
  border-radius: 6px;
  overflow: hidden;
  cursor: pointer;
  border: 2px solid transparent;
  transition: border-color 0.3s ease;
  flex-shrink: 0;
}

.thumbnail.active {
  border-color: #3498db;
}

.thumbnail img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* Product Info */
.product-info {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.product-title {
  font-size: 2rem;
  color: #2c3e50;
  margin: 0;
  line-height: 1.2;
}

.product-category {
  color: #7f8c8d;
  font-size: 1rem;
  text-transform: capitalize;
  margin: 0;
}

.price-section {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}

.current-price {
  font-size: 2rem;
  font-weight: bold;
  color: #27ae60;
}

.original-price {
  font-size: 1.2rem;
  color: #7f8c8d;
  text-decoration: line-through;
}

.free-badge {
  background: #27ae60;
  color: white;
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: bold;
}

.stock-status {
  font-size: 1rem;
  font-weight: 500;
}

.stock-status.low-stock {
  color: #e74c3c;
}

/* Selection Sections */
.color-selection,
.size-selection {
  padding: 1rem 0;
  border-top: 1px solid #ecf0f1;
}

.color-selection h3,
.size-selection h3 {
  margin: 0 0 1rem 0;
  color: #2c3e50;
  font-size: 1.1rem;
}

.color-options,
.size-options {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.color-option {
  position: relative;
  width: 80px;
  height: 40px;
  border-radius: 6px;
  cursor: pointer;
  border: 2px solid transparent;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.7rem;
  color: white;
  text-shadow: 0 1px 2px rgba(0,0,0,0.5);
}

.color-option.selected {
  border-color: #3498db;
  transform: scale(1.05);
}

.color-option.unavailable {
  opacity: 0.5;
  cursor: not-allowed;
}

.color-name {
  font-weight: bold;
}

.unavailable-badge {
  position: absolute;
  bottom: -20px;
  font-size: 0.6rem;
  color: #e74c3c;
  white-space: nowrap;
}

.size-option {
  padding: 0.5rem 1rem;
  border: 2px solid #bdc3c7;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-weight: 500;
  min-width: 50px;
  text-align: center;
}

.size-option.selected {
  border-color: #3498db;
  background: #3498db;
  color: white;
}

.size-option.unavailable {
  opacity: 0.5;
  cursor: not-allowed;
  text-decoration: line-through;
}

/* Purchase Section */
.purchase-section {
  padding: 1rem 0;
  border-top: 1px solid #ecf0f1;
}

.quantity-selector {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;
}

.quantity-controls {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.quantity-btn {
  width: 35px;
  height: 35px;
  border: 1px solid #bdc3c7;
  background: white;
  border-radius: 4px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1rem;
  transition: all 0.3s ease;
}

.quantity-btn:hover:not(:disabled) {
  background: #ecf0f1;
}

.quantity-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.quantity-input {
  width: 60px;
  height: 35px;
  border: 1px solid #bdc3c7;
  border-radius: 4px;
  text-align: center;
  font-size: 1rem;
}

.add-to-cart-btn {
  width: 100%;
  padding: 1rem 2rem;
  background: #27ae60;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 1.1rem;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s ease;
}

.add-to-cart-btn:hover:not(.disabled) {
  background: #219a52;
  transform: translateY(-2px);
}

.add-to-cart-btn.disabled {
  background: #bdc3c7;
  cursor: not-allowed;
  transform: none;
}

/* Description and Features */
.product-description,
.product-features {
  padding: 1rem 0;
  border-top: 1px solid #ecf0f1;
}

.product-description h3,
.product-features h3 {
  margin: 0 0 1rem 0;
  color: #2c3e50;
}

.product-features ul {
  margin: 0;
  padding-left: 1.5rem;
}

.product-features li {
  margin-bottom: 0.5rem;
  color: #5d6d7e;
}

/* Recommendations */
.recommendations-section,
.similar-products-section {
  margin-bottom: 3rem;
}

.recommendations-section h2,
.similar-products-section h2 {
  color: #2c3e50;
  margin-bottom: 1.5rem;
  font-size: 1.5rem;
}

.recommendations-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1.5rem;
}

.similar-products-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1.5rem;
}

.recommendation-card,
.similar-product-card {
  background: white;
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.recommendation-card:hover,
.similar-product-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 25px rgba(0,0,0,0.15);
}

.recommendation-image,
.similar-product-image {
  width: 100%;
  height: 150px;
  background: #f8f9fa;
  overflow: hidden;
}

.recommendation-image img,
.similar-product-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.no-image {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #7f8c8d;
}

.recommendation-info,
.similar-product-info {
  padding: 1rem;
}

.recommendation-info h4,
.similar-product-info h4 {
  margin: 0 0 0.5rem 0;
  color: #2c3e50;
  font-size: 1rem;
}

.recommendation-price,
.similar-product-price {
  font-weight: bold;
  color: #27ae60;
  margin: 0 0 0.25rem 0;
}

.recommendation-category {
  color: #7f8c8d;
  font-size: 0.8rem;
  margin: 0;
}

/* Loading and Error States */
.loading-state,
.error-state {
  text-align: center;
  padding: 4rem 2rem;
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #3498db;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 1rem;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.error-state h2 {
  color: #e74c3c;
  margin-bottom: 1rem;
}

/* Responsive Design */
@media (max-width: 768px) {
  .product-main {
    grid-template-columns: 1fr;
    gap: 2rem;
    padding: 1rem;
  }
  
  .main-image {
    height: 300px;
  }
  
  .product-title {
    font-size: 1.5rem;
  }
  
  .current-price {
    font-size: 1.5rem;
  }
  
  .recommendations-grid {
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  }
  
  .similar-products-grid {
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  }
}

@media (max-width: 480px) {
  .container {
    padding: 0 15px;
  }
  
  .color-options,
  .size-options {
    justify-content: center;
  }
  
  .quantity-selector {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
  }
}
</style>