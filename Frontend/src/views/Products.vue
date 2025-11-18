<template>
  <div class="products-page">
    <div class="container">
      <h1>Our Products</h1>

      <!-- Filters -->
      <div class="filters">
        <input 
          type="text" 
          v-model="search" 
          placeholder="Search products..." 
          class="search-input"
        >
        <select v-model="categoryFilter">
          <option value="">All Categories</option>
          <option v-for="category in categories" :key="category">{{ category }}</option>
        </select>
      </div>

      <!-- Products Grid -->
      <div class="products-grid">
        <div 
          v-for="product in filteredProducts" 
          :key="product._id" 
          class="product-card"
          @click="viewProduct(product)"
        >
          <div class="product-image">
            <img 
              v-if="product.images && product.images.length > 0" 
              :src="getImageUrl(product.images[0])" 
              :alt="product.name"
              @error="handleImageError"
            >
            <div v-else class="no-image">No Image</div>
            
            <!-- Free Product Badge -->
            <div v-if="product.isFree" class="free-badge">
              FREE
            </div>
          </div>
          <div class="product-info">
            <h3>{{ product.name }}</h3>
            <p class="product-category">{{ product.category }}</p>
            <p class="product-description">{{ truncateDescription(product.description) }}</p>
            <p class="product-price">₦{{ product.price.toLocaleString() }}</p>
            <p class="product-stock" :class="{ 'low-stock': product.stock < 10 }">
              {{ product.stock > 0 ? `In stock: ${product.stock}` : 'Out of stock' }}
            </p>
            
            <!-- Color Variants Preview -->
            <div v-if="product.variants && product.variants.length > 0" class="color-preview">
              <div 
                v-for="variant in getUniqueColors(product.variants)" 
                :key="variant"
                class="color-dot"
                :style="{ backgroundColor: getColorCode(variant) }"
                :title="variant"
              ></div>
              <span class="color-count">
                {{ getUniqueColors(product.variants).length }} colors
              </span>
            </div>
            
            <button 
              v-if="product.stock > 0"
              @click.stop="addToCart(product)" 
              class="btn btn-primary"
            >
              Add to Cart
            </button>
            <button v-else class="btn btn-secondary" disabled>
              Out of Stock
            </button>
          </div>
        </div>
      </div>

      <!-- No Products Message -->
      <div v-if="filteredProducts.length === 0 && !loading" class="no-products">
        <p>No products found matching your criteria.</p>
      </div>

      <!-- Loading State -->
      <div v-if="loading" class="loading-state">
        <div class="loading-spinner"></div>
        <p>Loading products...</p>
      </div>

      <!-- Load More Button -->
      <div v-if="hasMoreProducts && !loading" class="load-more">
        <button @click="loadMoreProducts" class="btn btn-outline">
          Load More Products
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios';

export default {
  name: 'Products',
  setup() {
    const products = ref([]);
    const search = ref('');
    const categoryFilter = ref('');
    const loading = ref(false);
    const currentPage = ref(1);
    const hasMoreProducts = ref(true);
    const router = useRouter();

    const loadProducts = async (page = 1, append = false) => {
      try {
        loading.value = true;
        const response = await axios.get('http://localhost:5000/api/products', {
          params: {
            page: page,
            limit: 12
          }
        });
        
        if (append) {
          products.value = [...products.value, ...response.data.data];
        } else {
          products.value = response.data.data;
        }
        
        hasMoreProducts.value = response.data.hasMore;
        currentPage.value = page;
      } catch (error) {
        console.error('Error loading products:', error);
      } finally {
        loading.value = false;
      }
    };

    const loadMoreProducts = async () => {
      await loadProducts(currentPage.value + 1, true);
    };

    const categories = computed(() => {
      return [...new Set(products.value.map(p => p.category))];
    });

    const filteredProducts = computed(() => {
      return products.value.filter(product => {
        const matchesSearch =
          product.name.toLowerCase().includes(search.value.toLowerCase()) ||
          product.description.toLowerCase().includes(search.value.toLowerCase());
        const matchesCategory =
          !categoryFilter.value || product.category === categoryFilter.value;
        return matchesSearch && matchesCategory;
      });
    });

    const getImageUrl = (imagePath) => {
      return `http://localhost:5000/uploads/${imagePath}`;
    };

    const handleImageError = (event) => {
      event.target.style.display = 'none';
      event.target.nextElementSibling.style.display = 'flex';
    };

    const truncateDescription = (description) => {
      if (!description) return '';
      return description.length > 100 
        ? description.substring(0, 100) + '...' 
        : description;
    };

    const viewProduct = (product) => {
      router.push(`/product/${product._id}`);
    };

    const addToCart = (product) => {
      const cart = JSON.parse(localStorage.getItem('cart') || '[]');
      const existingItem = cart.find(item => item.product._id === product._id);
      
      if (existingItem) {
        existingItem.quantity += 1;
      } else {
        cart.push({
          product: product,
          quantity: 1
        });
      }
      
      localStorage.setItem('cart', JSON.stringify(cart));
      alert('Product added to cart!');
    };

    const getUniqueColors = (variants) => {
      const colors = variants.map(v => v.color).filter(Boolean);
      return [...new Set(colors)];
    };

    const getColorCode = (colorName) => {
      const colorMap = {
        'red': '#ff0000',
        'blue': '#0000ff',
        'green': '#008000',
        'black': '#000000',
        'white': '#ffffff',
        'yellow': '#ffff00',
        'purple': '#800080',
        'pink': '#ffc0cb',
        'orange': '#ffa500',
        'gray': '#808080',
        'brown': '#a52a2a',
        'navy': '#000080'
      };
      return colorMap[colorName.toLowerCase()] || '#cccccc';
    };

    onMounted(async () => {
      await loadProducts();
    });

    return {
      products,
      search,
      categoryFilter,
      categories,
      filteredProducts,
      loading,
      hasMoreProducts,
      getImageUrl,
      handleImageError,
      truncateDescription,
      viewProduct,
      addToCart,
      loadMoreProducts,
      getUniqueColors,
      getColorCode
    };
  }
}
</script>

<style scoped>
.products-page {
  padding: 2rem 0;
  background: #f8f9fa;
  min-height: 100vh;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

h1 {
  text-align: center;
  color: #2c3e50;
  margin-bottom: 2rem;
}

.filters {
  display: flex;
  gap: 1rem;
  margin-bottom: 2rem;
  flex-wrap: wrap;
}

.search-input {
  flex: 1;
  min-width: 250px;
  padding: 0.75rem;
  border: 2px solid #e1e8ed;
  border-radius: 8px;
  font-size: 1rem;
}

select {
  padding: 0.75rem;
  border: 2px solid #e1e8ed;
  border-radius: 8px;
  font-size: 1rem;
  min-width: 150px;
  background: white;
}

.products-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 2rem;
  margin-bottom: 2rem;
}

.product-card {
  background: white;
  border: 1px solid #e1e8ed;
  border-radius: 12px;
  padding: 1.5rem;
  text-align: center;
  transition: all 0.3s ease;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  cursor: pointer;
  position: relative;
}

.product-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
}

.product-image {
  width: 100%;
  height: 200px;
  background: #f8f9fa;
  border-radius: 8px;
  margin-bottom: 1rem;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

.product-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.no-image {
  color: #7f8c8d;
  font-size: 0.9rem;
}

.free-badge {
  position: absolute;
  top: 10px;
  right: 10px;
  background: #27ae60;
  color: white;
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 0.7rem;
  font-weight: bold;
}

.product-info h3 {
  margin: 0 0 0.5rem 0;
  color: #2c3e50;
  font-size: 1.2rem;
  line-height: 1.3;
}

.product-category {
  color: #7f8c8d;
  font-size: 0.9rem;
  margin: 0 0 0.5rem 0;
  text-transform: capitalize;
}

.product-description {
  color: #7f8c8d;
  margin: 0.5rem 0;
  line-height: 1.4;
  font-size: 0.9rem;
}

.product-price {
  font-size: 1.25rem;
  font-weight: bold;
  color: #27ae60;
  margin: 0.5rem 0;
}

.product-stock {
  font-size: 0.9rem;
  margin: 0.5rem 0;
  color: #27ae60;
}

.product-stock.low-stock {
  color: #e74c3c;
}

.color-preview {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  margin: 0.5rem 0;
  flex-wrap: wrap;
}

.color-dot {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 2px solid white;
  box-shadow: 0 1px 3px rgba(0,0,0,0.3);
}

.color-count {
  font-size: 0.8rem;
  color: #7f8c8d;
}

.btn {
  width: 100%;
  margin-top: 1rem;
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
}

.btn-primary {
  background: #3498db;
  color: white;
}

.btn-primary:hover {
  background: #2980b9;
}

.btn-secondary {
  background: #95a5a6;
  color: white;
  cursor: not-allowed;
}

.btn-outline {
  background: transparent;
  color: #3498db;
  border: 2px solid #3498db;
}

.btn-outline:hover {
  background: #3498db;
  color: white;
}

.no-products {
  text-align: center;
  padding: 3rem;
  color: #7f8c8d;
  background: white;
  border-radius: 12px;
}

.loading-state {
  text-align: center;
  padding: 3rem;
  color: #7f8c8d;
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

.load-more {
  text-align: center;
  margin-top: 2rem;
}

@media (max-width: 768px) {
  .filters {
    flex-direction: column;
  }
  
  .search-input,
  select {
    min-width: auto;
  }
  
  .products-grid {
    grid-template-columns: 1fr;
  }
}
</style>