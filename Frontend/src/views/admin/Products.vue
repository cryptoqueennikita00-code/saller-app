<template>
  <div class="products-page">
    <div class="container">
      <h1>Products</h1>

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

      <!-- Add Product Form (Admin Only) -->
      <div class="add-product">
        <h2>Add New Product</h2>
        <form @submit.prevent="submitProduct" class="add-product-form">
          <input type="text" v-model="newProduct.name" placeholder="Product Name" required />
          <input type="text" v-model="newProduct.category" placeholder="Category" required />
          <textarea v-model="newProduct.description" placeholder="Description" required></textarea>
          <input type="number" v-model="newProduct.price" placeholder="Price" required />
          <input type="number" v-model="newProduct.stock" placeholder="Stock" required />
          <input type="file" multiple @change="handleImages" />
          <button type="submit">Add Product</button>
        </form>
      </div>

      <!-- Products Grid -->
      <div class="products-grid">
        <div 
          v-for="product in filteredProducts" 
          :key="product._id" 
          class="product-card"
        >
          <div class="product-image">
            <img 
              v-if="product.images && product.images.length > 0" 
              :src="`http://localhost:5000/uploads/${product.images[0]}`" 
              :alt="product.name"
            >
            <div v-else class="no-image">No Image</div>
          </div>
          <div class="product-info">
            <h3>{{ product.name }}</h3>
            <p class="product-description">{{ product.description }}</p>
            <p class="product-price">${{ product.price }}</p>
            <p class="product-stock" :class="{ 'low-stock': product.stock < 10 }">
              In stock: {{ product.stock }}
            </p>
          </div>
        </div>
      </div>

      <!-- No Products Message -->
      <div v-if="filteredProducts.length === 0" class="no-products">
        <p>No products found matching your criteria.</p>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, computed } from 'vue';
import axios from 'axios';

export default {
  name: 'Products',
  setup() {
    const products = ref([]);
    const search = ref('');
    const categoryFilter = ref('');

    const newProduct = ref({
      name: '',
      category: '',
      description: '',
      price: 0,
      stock: 0,
      images: []
    });

    // Load products from backend
    const loadProducts = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/products/');
        products.value = response.data;
        console.log(products.value)
      } catch (error) {
        console.error('Error loading products:', error);
      }
    };

    // Categories for filter dropdown
    const categories = computed(() => {
      return [...new Set(products.value.map(p => p.category))];
    });

    // Filtered products based on search and category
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

    // Handle file selection for images
    const handleImages = (event) => {
      newProduct.value.images = Array.from(event.target.files);
    };

    // Submit new product to backend
    const submitProduct = async () => {
      const formData = new FormData();
      formData.append('name', newProduct.value.name);
      formData.append('category', newProduct.value.category);
      formData.append('description', newProduct.value.description);
      formData.append('price', newProduct.value.price);
      formData.append('stock', newProduct.value.stock);
      newProduct.value.images.forEach(file => {
        formData.append('images', file);
      });

      try {
        await axios.post('http://localhost:5000/api/products', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        alert('Product added successfully!');
        // Reset form
        newProduct.value = { name: '', category: '', description: '', price: 0, stock: 0, images: [] };
        loadProducts(); // Reload products
      } catch (err) {
        console.error('Failed to add product:', err);
        alert('Failed to add product');
      }
    };

    onMounted(() => {
      loadProducts();
    });

    return {
      products,
      search,
      categoryFilter,
      categories,
      filteredProducts,
      newProduct,
      handleImages,
      submitProduct
    };
  }
};
</script>

<style scoped>
/* Styles are same as your previous code, plus styles for add-product-form */
.add-product {
  margin: 2rem 0;
  padding: 1rem;
  border: 1px solid #ddd;
  border-radius: 10px;
  background: #f9f9f9;
}

.add-product-form input,
.add-product-form textarea {
  display: block;
  width: 100%;
  margin: 0.5rem 0;
  padding: 0.75rem;
  border: 1px solid #ccc;
  border-radius: 5px;
}

.add-product-form button {
  padding: 0.75rem 1.5rem;
  background: #27ae60;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
}

.add-product-form button:hover {
  background: #219150;
}
</style>
