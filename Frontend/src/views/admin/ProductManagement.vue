<template>
  <div class="product-management">
    <div class="admin-header">
      <div class="container">
        <h1>Product Management</h1>
        <p>Manage your products and free pricing</p>
      </div>
    </div>

    <div class="container">
      <!-- Add Product Form -->
      <div class="add-product-section">
        <h2>Add New Product</h2>
        <form @submit.prevent="addProduct" class="product-form" enctype="multipart/form-data">
          <div class="form-row">
            <div class="form-group">
              <label>Product Name *</label>
              <input 
                type="text" 
                v-model="newProduct.name" 
                placeholder="Enter product name"
                required
                :disabled="loading"
              >
            </div>
            <div class="form-group">
              <label>Category *</label>
              <input 
                type="text" 
                v-model="newProduct.category" 
                placeholder="Enter category"
                required
                :disabled="loading"
              >
            </div>
          </div>

          <div class="form-group">
            <label>Description *</label>
            <textarea 
              v-model="newProduct.description" 
              placeholder="Enter product description"
              required
              :disabled="loading"
              rows="4"
            ></textarea>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>Price (₦) <span v-if="!newProduct.isFree">*</span></label>
              <input 
                type="number" 
                v-model="newProduct.price" 
                step="0.01" 
                placeholder="0.00"
                :required="!newProduct.isFree"
                :disabled="loading || newProduct.isFree"
              >
              <small v-if="newProduct.isFree" class="hint">
                Price automatically set to ₦0 for free products
              </small>
            </div>
            <div class="form-group">
              <label>Stock *</label>
              <input 
                type="number" 
                v-model="newProduct.stock" 
                placeholder="Enter stock quantity"
                required
                min="0"
                :disabled="loading"
              >
            </div>
          </div>

          <!-- Image Upload Section - FIXED FOR MULTIPLE IMAGES -->
          <div class="form-group">
            <label>Product Images (Max 10 images)</label>
            <div class="image-upload-section">
              <input 
                type="file" 
                multiple 
                @change="handleImageUpload" 
                accept="image/*"
                ref="fileInput"
                class="file-input"
                :disabled="loading"
                :max="10"
              >
              <div class="upload-info">
                <small>Select up to 10 images (JPEG, PNG, JPG). Max 10MB per image.</small>
                <div class="selected-count" v-if="selectedImages.length > 0">
                  {{ selectedImages.length }} image(s) selected
                </div>
              </div>
              
              <!-- Image Preview with Remove Option -->
              <div v-if="selectedImages.length > 0" class="image-preview">
                <div 
                  v-for="(image, index) in selectedImages" 
                  :key="index" 
                  class="preview-item"
                >
                  <img :src="image.preview" :alt="`Preview ${index + 1}`" />
                  <button 
                    type="button" 
                    @click="removeImage(index)" 
                    class="remove-btn"
                    :disabled="loading"
                    title="Remove image"
                  >
                    ×
                  </button>
                  <div class="preview-info">
                    <span class="file-name">{{ image.file.name }}</span>
                    <span class="file-size">{{ formatFileSize(image.file.size) }}</span>
                  </div>
                </div>
              </div>

              <!-- Upload Progress -->
              <div v-if="uploadProgress > 0 && uploadProgress < 100" class="upload-progress">
                <div class="progress-bar">
                  <div 
                    class="progress-fill" 
                    :style="{ width: uploadProgress + '%' }"
                  ></div>
                </div>
                <span class="progress-text">{{ uploadProgress }}% uploaded</span>
              </div>
            </div>
          </div>

          <!-- Free Pricing Options -->
          <div class="free-pricing-section">
            <h3>Free Pricing Options</h3>
            <div class="free-pricing-options">
              <label class="checkbox-label">
                <input 
                  type="checkbox" 
                  v-model="newProduct.isFree"
                  :disabled="loading"
                >
                <span class="checkmark"></span>
                Mark as Free Product
              </label>
              
              <div v-if="newProduct.isFree" class="free-options">
                <label class="checkbox-label">
                  <input 
                    type="checkbox" 
                    v-model="newProduct.isPublic"
                    :disabled="loading"
                  >
                  <span class="checkmark"></span>
                  Make Public (Visible to all users at ₦0)
                </label>
                
                <div v-if="newProduct.isPublic" class="public-notice">
                  <i class="icon-info">ℹ️</i>
                  <span>This product will be available to all users for free</span>
                </div>
                <div v-else class="private-notice">
                  <i class="icon-lock">🔒</i>
                  <span>Only admins can see and purchase this product for free</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Validation Errors -->
          <div v-if="formErrors.length > 0" class="validation-errors">
            <h4>Please fix the following errors:</h4>
            <ul>
              <li v-for="error in formErrors" :key="error">{{ error }}</li>
            </ul>
          </div>

          <button 
            type="submit" 
            class="btn btn-primary" 
            :disabled="loading || !isFormValid"
            :title="!isFormValid ? 'Please fill all required fields correctly' : 'Add product'"
          >
            <span v-if="loading">
              <div class="loading-spinner"></div>
              Adding Product...
            </span>
            <span v-else>Add Product</span>
          </button>

          <div v-if="error" class="error-message">
            {{ error }}
          </div>
          <div v-if="success" class="success-message">
            {{ success }}
          </div>
        </form>
      </div>

      <!-- Products List -->
      <div class="products-section">
        <div class="section-header">
          <h2>Your Products</h2>
          <div class="filters">
            <select v-model="viewFilter" class="filter-select" @change="loadProducts">
              <option value="all">All Products</option>
              <option value="free">Free Products</option>
              <option value="public">Public Free</option>
              <option value="private">Private Free</option>
            </select>
          </div>
        </div>

        <div v-if="loadingProducts" class="loading-state">
          <div class="loading-spinner"></div>
          <p>Loading products...</p>
        </div>
        
        <div v-else-if="products.length === 0" class="empty-state">
          <i class="icon-products">📦</i>
          <h3>No products found</h3>
          <p>Start by adding your first product above</p>
        </div>

        <div v-else class="products-grid">
          <div 
            v-for="product in products" 
            :key="product._id" 
            class="product-card"
            :class="{ 'free-product': product.isFree, 'public-free': product.isFree && product.isPublic }"
          >
            <div class="product-image">
              <img 
                v-if="product.images && product.images.length > 0" 
                :src="getImageUrl(product.images[0])" 
                :alt="product.name"
                @error="handleImageError"
              >
              <div v-else class="no-image">
                <i class="icon-no-image">🖼️</i>
                <span>No Image</span>
              </div>
              
              <!-- Free Product Badge -->
              <div v-if="product.isFree" class="free-badge">
                <span v-if="product.isPublic">FREE</span>
                <span v-else>FREE (Admin)</span>
              </div>

              <!-- Image Count Badge -->
              <div v-if="product.images && product.images.length > 0" class="image-count-badge">
                {{ product.images.length }} 📷
              </div>
            </div>
            
            <div class="product-info">
              <h3>{{ product.name }}</h3>
              <p class="product-category">{{ product.category }}</p>
              <p class="product-description">{{ truncateDescription(product.description) }}</p>
              
              <div class="product-pricing">
                <span v-if="product.isFree && product.isPublic" class="price-free">₦0</span>
                <span v-else class="price-normal">₦{{ (product.price || 0).toLocaleString() }}</span>
                
                <span v-if="product.isFree && !product.isPublic" class="original-price">
                  ₦{{ (product.originalPrice || product.price || 0).toLocaleString() }}
                </span>
              </div>
              
              <div class="product-meta">
                <span class="stock">Stock: {{ product.stock }}</span>
                <span class="sales">Sales: {{ product.salesCount || 0 }}</span>
              </div>
              
              <div class="free-status" v-if="product.isFree">
                <span v-if="product.isPublic" class="status-public">Public</span>
                <span v-else class="status-private">Private</span>
              </div>

              <!-- Image Gallery Preview -->
              <div class="image-gallery-preview" v-if="product.images && product.images.length > 1">
                <div class="gallery-thumbnails">
                  <div 
                    v-for="(image, index) in product.images.slice(0, 4)" 
                    :key="index" 
                    class="gallery-thumbnail"
                    :class="{ 'more-images': index === 3 && product.images.length > 4 }"
                  >
                    <img 
                      v-if="index < 3 || product.images.length === 4" 
                      :src="getImageUrl(image)" 
                      :alt="`Thumbnail ${index + 1}`"
                    >
                    <div v-else class="more-count">+{{ product.images.length - 3 }}</div>
                  </div>
                </div>
                <small class="gallery-info">{{ product.images.length }} images</small>
              </div>
            </div>
            
            <div class="product-actions">
              <button 
                v-if="product.isFree && !product.isPublic && canManageProduct(product)"
                @click="makePublic(product)" 
                class="btn btn-success btn-sm"
                :disabled="loadingAction"
              >
                Make Public
              </button>
              <button 
                v-else-if="product.isFree && product.isPublic && canManageProduct(product)"
                @click="makePrivate(product)" 
                class="btn btn-warning btn-sm"
                :disabled="loadingAction"
              >
                Make Private
              </button>
              
              <button 
                @click="editProduct(product)" 
                class="btn btn-primary btn-sm"
                :disabled="loadingAction"
              >
                Edit
              </button>
              <button 
                @click="deleteProduct(product._id)" 
                class="btn btn-danger btn-sm"
                :disabled="loadingAction"
              >
                Delete
              </button>

              <!-- Add More Images Button -->
              <button 
                @click="openAddImagesModal(product)" 
                class="btn btn-info btn-sm"
                :disabled="loadingAction"
                title="Add more images"
              >
                Add Images
              </button>
            </div>
          </div>
        </div>

        <!-- Load More Button -->
        <div class="load-more-section" v-if="hasMoreProducts">
          <button @click="loadMoreProducts" class="btn btn-outline" :disabled="loadingProducts">
            Load More Products
          </button>
        </div>
      </div>
    </div>

    <!-- Add Images Modal -->
    <div v-if="showAddImagesModal" class="modal-overlay">
      <div class="modal">
        <h3>Add Images to {{ selectedProduct?.name }}</h3>
        
        <div class="current-images" v-if="selectedProduct && selectedProduct.images.length > 0">
          <h4>Current Images ({{ selectedProduct.images.length }}/10)</h4>
          <div class="current-images-grid">
            <div 
              v-for="(image, index) in selectedProduct.images" 
              :key="index" 
              class="current-image-item"
            >
              <img :src="getImageUrl(image)" :alt="`Current image ${index + 1}`">
              <button 
                @click="deleteProductImage(selectedProduct._id, index)" 
                class="btn btn-danger btn-sm delete-image-btn"
                :disabled="loadingAction"
              >
                Delete
              </button>
            </div>
          </div>
        </div>

        <div class="add-new-images">
          <h4>Add New Images</h4>
          <input 
            type="file" 
            multiple 
            @change="handleAdditionalImages" 
            accept="image/*"
            ref="additionalFileInput"
            class="file-input"
            :disabled="loadingAction"
            :max="10 - (selectedProduct?.images.length || 0)"
          >
          <small>You can add up to {{ 10 - (selectedProduct?.images.length || 0) }} more images</small>
          
          <div v-if="additionalImages.length > 0" class="additional-images-preview">
            <div 
              v-for="(image, index) in additionalImages" 
              :key="index" 
              class="preview-item"
            >
              <img :src="image.preview" :alt="`Additional preview ${index + 1}`">
              <button 
                @click="removeAdditionalImage(index)" 
                class="remove-btn"
                :disabled="loadingAction"
              >
                ×
              </button>
            </div>
          </div>
        </div>

        <div class="modal-actions">
          <button 
            type="button" 
            @click="closeAddImagesModal" 
            class="btn btn-secondary"
            :disabled="loadingAction"
          >
            Cancel
          </button>
          <button 
            type="button" 
            @click="submitAdditionalImages" 
            class="btn btn-success"
            :disabled="loadingAction || additionalImages.length === 0"
          >
            Add {{ additionalImages.length }} Image(s)
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted, watch } from 'vue';
import axios from 'axios';

export default {
  name: 'ProductManagement',
  setup() {
    const products = ref([]);
    const loading = ref(false);
    const loadingProducts = ref(false);
    const loadingAction = ref(false);
    const selectedImages = ref([]);
    const additionalImages = ref([]);
    const fileInput = ref(null);
    const additionalFileInput = ref(null);
    const error = ref('');
    const success = ref('');
    const viewFilter = ref('all');
    const currentPage = ref(1);
    const hasMoreProducts = ref(true);
    const uploadProgress = ref(0);
    const showAddImagesModal = ref(false);
    const selectedProduct = ref(null);
    
    const user = ref(JSON.parse(localStorage.getItem('user') || '{}'));
    
    const newProduct = ref({
      name: '',
      description: '',
      price: 0,
      category: '',
      stock: 0,
      isFree: false,
      isPublic: false
    });

    // Watch for free product changes to auto-set price to 0
    watch(() => newProduct.value.isFree, (isFree) => {
      if (isFree) {
        newProduct.value.price = 0;
        // If making free, default to public
        if (!newProduct.value.isPublic) {
          newProduct.value.isPublic = true;
        }
      }
    });

    // Enhanced form validation with detailed errors
    const formErrors = computed(() => {
      const errors = [];
      const product = newProduct.value;
      
      if (!product.name?.trim()) errors.push('Product name is required');
      if (!product.description?.trim()) errors.push('Description is required');
      if (!product.category?.trim()) errors.push('Category is required');
      if (product.stock < 0 || product.stock === '') errors.push('Stock must be 0 or greater');
      
      // For paid products, price must be positive
      if (!product.isFree && (product.price <= 0 || isNaN(product.price) || product.price === '')) {
        errors.push('Price must be greater than 0 for paid products');
      }
      
      // Validate images
      if (selectedImages.value.length === 0) {
        errors.push('At least one image is required');
      }
      if (selectedImages.value.length > 10) {
        errors.push('Maximum 10 images allowed');
      }
      
      return errors;
    });

    // Fixed isFormValid computed property
    const isFormValid = computed(() => {
      return formErrors.value.length === 0;
    });

    // Handle image selection for new product
    const handleImageUpload = (event) => {
      const files = Array.from(event.target.files);
      const currentCount = selectedImages.value.length;
      const availableSlots = 10 - currentCount;
      
      // Clear previous error
      error.value = '';
      
      // Validate total file count
      if (files.length > availableSlots) {
        error.value = `You can only select up to ${availableSlots} more images (max 10 total)`;
        return;
      }
      
      files.forEach(file => {
        // Validate file type
        if (!file.type.startsWith('image/')) {
          error.value = 'Only image files are allowed';
          return;
        }
        
        // Validate file size (10MB max)
        if (file.size > 10 * 1024 * 1024) {
          error.value = `File ${file.name} is too large. Maximum size is 10MB.`;
          return;
        }
        
        const reader = new FileReader();
        
        reader.onload = (e) => {
          selectedImages.value.push({
            file: file,
            preview: e.target.result
          });
        };
        
        reader.onerror = () => {
          error.value = 'Error reading file: ' + file.name;
        };
        
        reader.readAsDataURL(file);
      });
    };

    // Handle additional images for existing product
    const handleAdditionalImages = (event) => {
      const files = Array.from(event.target.files);
      const currentCount = selectedProduct.value?.images.length || 0;
      const availableSlots = 10 - currentCount;
      
      error.value = '';
      
      if (files.length > availableSlots) {
        error.value = `You can only add up to ${availableSlots} more images (max 10 total)`;
        return;
      }
      
      files.forEach(file => {
        if (!file.type.startsWith('image/')) {
          error.value = 'Only image files are allowed';
          return;
        }
        
        if (file.size > 10 * 1024 * 1024) {
          error.value = `File ${file.name} is too large. Maximum size is 10MB.`;
          return;
        }
        
        const reader = new FileReader();
        
        reader.onload = (e) => {
          additionalImages.value.push({
            file: file,
            preview: e.target.result
          });
        };
        
        reader.readAsDataURL(file);
      });
    };

    // Remove selected image from new product
    const removeImage = (index) => {
      selectedImages.value.splice(index, 1);
    };

    // Remove additional image
    const removeAdditionalImage = (index) => {
      additionalImages.value.splice(index, 1);
    };

    // Format file size for display
    const formatFileSize = (bytes) => {
      if (bytes === 0) return '0 Bytes';
      const k = 1024;
      const sizes = ['Bytes', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    // Handle broken images
    const handleImageError = (event) => {
      event.target.style.display = 'none';
      if (event.target.nextElementSibling) {
        event.target.nextElementSibling.style.display = 'flex';
      }
    };

    const loadProducts = async () => {
      try {
        loadingProducts.value = true;
        error.value = '';
        
        const token = localStorage.getItem('token');
        const params = {
          page: 1,
          limit: 12,
          showFree: viewFilter.value === 'all' ? 'true' : viewFilter.value
        };
        
        const response = await axios.get('http://localhost:5000/api/products', {
          headers: { Authorization: `Bearer ${token}` },
          params: params
        });
        
        products.value = response.data.data;
        currentPage.value = 1;
        hasMoreProducts.value = response.data.hasMore;
      } catch (err) {
        console.error('Error loading products:', err);
        error.value = 'Failed to load products: ' + (err.response?.data?.message || err.message);
      } finally {
        loadingProducts.value = false;
      }
    };

    const loadMoreProducts = async () => {
      try {
        loadingProducts.value = true;
        const token = localStorage.getItem('token');
        const params = {
          page: currentPage.value + 1,
          limit: 12,
          showFree: viewFilter.value === 'all' ? 'true' : viewFilter.value
        };
        
        const response = await axios.get('http://localhost:5000/api/products', {
          headers: { Authorization: `Bearer ${token}` },
          params: params
        });
        
        products.value = [...products.value, ...response.data.data];
        currentPage.value++;
        hasMoreProducts.value = response.data.hasMore;
      } catch (err) {
        console.error('Error loading more products:', err);
        error.value = 'Failed to load more products';
      } finally {
        loadingProducts.value = false;
      }
    };

    const addProduct = async () => {
      try {
        loading.value = true;
        uploadProgress.value = 0;
        error.value = '';
        success.value = '';
        
        const token = localStorage.getItem('token');
        
        // Create FormData for file upload
        const formData = new FormData();
        
        // Append product data
        formData.append('name', newProduct.value.name);
        formData.append('description', newProduct.value.description);
        formData.append('price', newProduct.value.price.toString());
        formData.append('category', newProduct.value.category);
        formData.append('stock', newProduct.value.stock.toString());
        formData.append('isFree', newProduct.value.isFree.toString());
        formData.append('isPublic', newProduct.value.isPublic.toString());
        
        // Append images
        selectedImages.value.forEach((image, index) => {
          formData.append('images', image.file);
        });
        
        console.log('Sending product data:', {
          name: newProduct.value.name,
          price: newProduct.value.price,
          category: newProduct.value.category,
          stock: newProduct.value.stock,
          isFree: newProduct.value.isFree,
          isPublic: newProduct.value.isPublic,
          imageCount: selectedImages.value.length
        });
        
        const response = await axios.post('http://localhost:5000/api/products', formData, {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          },
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total) {
              uploadProgress.value = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            }
          }
        });
        
        // Reset form
        newProduct.value = {
          name: '',
          description: '',
          price: 0,
          category: '',
          stock: 0,
          isFree: false,
          isPublic: false
        };
        selectedImages.value = [];
        uploadProgress.value = 0;
        if (fileInput.value) {
          fileInput.value.value = '';
        }
        
        success.value = `Product added successfully with ${response.data.imagesCount} images!`;
        await loadProducts();
        
        // Clear success message after 3 seconds
        setTimeout(() => {
          success.value = '';
        }, 3000);
      } catch (err) {
        console.error('Error adding product:', err);
        const errorMessage = err.response?.data?.message || err.message || 'Please try again';
        error.value = 'Failed to add product: ' + errorMessage;
      } finally {
        loading.value = false;
        uploadProgress.value = 0;
      }
    };

    const canManageProduct = (product) => {
      return user.value.role === 'master_admin' || product.vendor?._id === user.value.id;
    };

    const makePublic = async (product) => {
      try {
        loadingAction.value = true;
        const token = localStorage.getItem('token');
        await axios.patch(`http://localhost:5000/api/products/${product._id}/toggle-public`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
        success.value = 'Product is now public!';
        await loadProducts();
      } catch (err) {
        error.value = 'Failed to make product public: ' + (err.response?.data?.message || err.message);
      } finally {
        loadingAction.value = false;
      }
    };

    const makePrivate = async (product) => {
      try {
        loadingAction.value = true;
        const token = localStorage.getItem('token');
        await axios.patch(`http://localhost:5000/api/products/${product._id}/toggle-public`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
        success.value = 'Product is now private!';
        await loadProducts();
      } catch (err) {
        error.value = 'Failed to make product private: ' + (err.response?.data?.message || err.message);
      } finally {
        loadingAction.value = false;
      }
    };

    const editProduct = (product) => {
      // Navigate to edit page or open edit modal
      alert('Edit functionality for: ' + product.name);
    };

    const deleteProduct = async (productId) => {
      if (confirm('Are you sure you want to delete this product? This action cannot be undone.')) {
        try {
          loadingAction.value = true;
          const token = localStorage.getItem('token');
          await axios.delete(`http://localhost:5000/api/products/${productId}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          success.value = 'Product deleted successfully!';
          await loadProducts();
        } catch (err) {
          error.value = 'Error deleting product: ' + (err.response?.data?.message || err.message);
        } finally {
          loadingAction.value = false;
        }
      }
    };

    // Add Images Modal Functions
    const openAddImagesModal = (product) => {
      selectedProduct.value = product;
      additionalImages.value = [];
      showAddImagesModal.value = true;
    };

    const closeAddImagesModal = () => {
      showAddImagesModal.value = false;
      selectedProduct.value = null;
      additionalImages.value = [];
      if (additionalFileInput.value) {
        additionalFileInput.value.value = '';
      }
    };

    const submitAdditionalImages = async () => {
      try {
        loadingAction.value = true;
        const token = localStorage.getItem('token');
        const formData = new FormData();
        
        // Append additional images
        additionalImages.value.forEach((image, index) => {
          formData.append('images', image.file);
        });
        
        const response = await axios.put(`http://localhost:5000/api/products/${selectedProduct.value._id}`, formData, {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        });
        
        success.value = `Added ${additionalImages.value.length} images successfully!`;
        closeAddImagesModal();
        await loadProducts();
      } catch (err) {
        error.value = 'Error adding images: ' + (err.response?.data?.message || err.message);
      } finally {
        loadingAction.value = false;
      }
    };

    const deleteProductImage = async (productId, imageIndex) => {
      if (confirm('Are you sure you want to delete this image?')) {
        try {
          loadingAction.value = true;
          const token = localStorage.getItem('token');
          await axios.delete(`http://localhost:5000/api/products/${productId}/images/${imageIndex}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          success.value = 'Image deleted successfully!';
          await loadProducts();
        } catch (err) {
          error.value = 'Error deleting image: ' + (err.response?.data?.message || err.message);
        } finally {
          loadingAction.value = false;
        }
      }
    };

    const getImageUrl = (imagePath) => {
      return `http://localhost:5000/uploads/${imagePath}`;
    };

    const truncateDescription = (description) => {
      if (!description) return '';
      return description.length > 100 
        ? description.substring(0, 100) + '...' 
        : description;
    };

    onMounted(() => {
      loadProducts();
    });

    return {
      products,
      newProduct,
      loading,
      loadingProducts,
      loadingAction,
      selectedImages,
      additionalImages,
      fileInput,
      additionalFileInput,
      error,
      success,
      viewFilter,
      hasMoreProducts,
      uploadProgress,
      showAddImagesModal,
      selectedProduct,
      user,
      formErrors,
      isFormValid,
      handleImageUpload,
      handleAdditionalImages,
      removeImage,
      removeAdditionalImage,
      formatFileSize,
      handleImageError,
      addProduct,
      loadProducts,
      loadMoreProducts,
      canManageProduct,
      makePublic,
      makePrivate,
      editProduct,
      deleteProduct,
      openAddImagesModal,
      closeAddImagesModal,
      submitAdditionalImages,
      deleteProductImage,
      getImageUrl,
      truncateDescription
    };
  }
}
</script>

<style scoped>
/* Add these new styles to your existing CSS */

.upload-info {
  margin-top: 0.5rem;
}

.selected-count {
  background: #3498db;
  color: white;
  padding: 0.25rem 0.5rem;
  border-radius: 12px;
  font-size: 0.8rem;
  font-weight: 500;
  margin-top: 0.25rem;
  display: inline-block;
}

.preview-info {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(0, 0, 0, 0.7);
  color: white;
  padding: 0.25rem;
  font-size: 0.7rem;
  display: flex;
  justify-content: space-between;
}

.file-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}

.file-size {
  flex-shrink: 0;
  margin-left: 0.5rem;
}

.upload-progress {
  margin-top: 1rem;
  padding: 1rem;
  background: #f8f9fa;
  border-radius: 8px;
}

.progress-bar {
  width: 100%;
  height: 8px;
  background: #e0e0e0;
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 0.5rem;
}

.progress-fill {
  height: 100%;
  background: #27ae60;
  transition: width 0.3s ease;
}

.progress-text {
  font-size: 0.8rem;
  color: #7f8c8d;
  text-align: center;
  display: block;
}

.image-count-badge {
  position: absolute;
  top: 10px;
  left: 10px;
  background: rgba(0, 0, 0, 0.7);
  color: white;
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 0.7rem;
  font-weight: bold;
}

.image-gallery-preview {
  margin-top: 1rem;
}

.gallery-thumbnails {
  display: flex;
  gap: 0.25rem;
  margin-bottom: 0.5rem;
}

.gallery-thumbnail {
  width: 40px;
  height: 40px;
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid #e0e0e0;
}

.gallery-thumbnail img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.gallery-thumbnail.more-images {
  background: #f8f9fa;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.7rem;
  font-weight: bold;
  color: #7f8c8d;
}

.more-count {
  font-size: 0.7rem;
  font-weight: bold;
}

.gallery-info {
  color: #7f8c8d;
  font-size: 0.8rem;
}

.current-images {
  margin-bottom: 1.5rem;
}

.current-images h4 {
  margin-bottom: 1rem;
  color: #2c3e50;
}

.current-images-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  gap: 1rem;
  margin-bottom: 1rem;
}

.current-image-item {
  position: relative;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 0.5rem;
  text-align: center;
}

.current-image-item img {
  width: 100%;
  height: 80px;
  object-fit: cover;
  border-radius: 4px;
  margin-bottom: 0.5rem;
}

.delete-image-btn {
  width: 100%;
  padding: 0.25rem;
  font-size: 0.7rem;
}

.add-new-images {
  margin-bottom: 1.5rem;
}

.add-new-images h4 {
  margin-bottom: 1rem;
  color: #2c3e50;
}

.additional-images-preview {
  display: flex;
  gap: 1rem;
  margin-top: 1rem;
  flex-wrap: wrap;
}

/* Rest of your existing CSS remains the same */
.product-management {
  min-height: 100vh;
  background: #f8f9fa;
  padding-bottom: 50px;
}

.admin-header {
  background: linear-gradient(135deg, #2c3e50, #34495e);
  color: white;
  padding: 30px 0;
  margin-bottom: 30px;
}

.admin-header h1 {
  margin: 0;
  font-size: 2rem;
}

.admin-header p {
  margin: 10px 0 0 0;
  opacity: 0.9;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

.add-product-section {
  background: white;
  padding: 30px;
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
  margin-bottom: 30px;
}

.add-product-section h2 {
  color: #2c3e50;
  margin-bottom: 25px;
  font-size: 1.5rem;
}

.product-form {
  max-width: 800px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-bottom: 20px;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  font-weight: 600;
  color: #2c3e50;
}

.form-group input,
.form-group textarea,
.form-group select {
  width: 100%;
  padding: 12px 15px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  transition: border-color 0.3s ease;
  background: white;
}

.form-group input:focus,
.form-group textarea:focus,
.form-group select:focus {
  outline: none;
  border-color: #3498db;
}

.form-group input:disabled,
.form-group textarea:disabled,
.form-group select:disabled {
  background: #f8f9fa;
  cursor: not-allowed;
}

.form-group textarea {
  height: 100px;
  resize: vertical;
}

.image-upload-section {
  margin-top: 10px;
}

.file-input {
  width: 100%;
  padding: 10px;
  border: 2px dashed #3498db;
  border-radius: 8px;
  background: #f8f9fa;
  cursor: pointer;
}

.file-input:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.image-upload-section small {
  display: block;
  margin-top: 5px;
  color: #7f8c8d;
  font-size: 0.8rem;
}

.image-preview {
  display: flex;
  gap: 15px;
  margin-top: 15px;
  flex-wrap: wrap;
}

.preview-item {
  position: relative;
  width: 100px;
  height: 100px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  overflow: hidden;
}

.preview-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.remove-btn {
  position: absolute;
  top: 5px;
  right: 5px;
  background: #e74c3c;
  color: white;
  border: none;
  border-radius: 50%;
  width: 24px;
  height: 24px;
  cursor: pointer;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.remove-btn:disabled {
  background: #95a5a6;
  cursor: not-allowed;
}

.hint {
  color: #7f8c8d;
  font-size: 0.8rem;
  margin-top: 5px;
  display: block;
}

.free-pricing-section {
  background: #f8f9fa;
  padding: 20px;
  border-radius: 8px;
  margin: 20px 0;
  border-left: 4px solid #27ae60;
}

.free-pricing-section h3 {
  margin: 0 0 15px 0;
  color: #2c3e50;
  font-size: 1.1rem;
}

.free-pricing-options {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  font-weight: 500;
}

.checkbox-label input[type="checkbox"] {
  margin: 0;
  width: auto;
}

.free-options {
  margin-left: 30px;
  padding: 15px;
  background: white;
  border-radius: 6px;
  border: 1px solid #e0e0e0;
}

.public-notice, .private-notice {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px;
  border-radius: 4px;
  font-size: 0.9rem;
  margin-top: 10px;
}

.public-notice {
  background: #d4edda;
  color: #155724;
  border: 1px solid #c3e6cb;
}

.private-notice {
  background: #fff3cd;
  color: #856404;
  border: 1px solid #ffeaa7;
}

.validation-errors {
  background: #f8d7da;
  color: #721c24;
  padding: 15px;
  border-radius: 6px;
  margin: 15px 0;
  border: 1px solid #f5c6cb;
}

.validation-errors h4 {
  margin: 0 0 10px 0;
  font-size: 1rem;
}

.validation-errors ul {
  margin: 0;
  padding-left: 20px;
}

.validation-errors li {
  margin: 5px 0;
}

.btn {
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary {
  background: #3498db;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: #2980b9;
}

.btn-success {
  background: #27ae60;
  color: white;
}

.btn-success:hover:not(:disabled) {
  background: #219a52;
}

.btn-warning {
  background: #f39c12;
  color: white;
}

.btn-warning:hover:not(:disabled) {
  background: #e67e22;
}

.btn-danger {
  background: #e74c3c;
  color: white;
}

.btn-danger:hover:not(:disabled) {
  background: #c0392b;
}

.btn-outline {
  background: transparent;
  color: #3498db;
  border: 2px solid #3498db;
}

.btn-outline:hover:not(:disabled) {
  background: #3498db;
  color: white;
}

.btn-sm {
  padding: 8px 12px;
  font-size: 0.8rem;
}

.loading-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid transparent;
  border-top: 2px solid currentColor;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.error-message {
  background: #f8d7da;
  color: #721c24;
  padding: 12px 15px;
  border-radius: 6px;
  margin-top: 15px;
  border: 1px solid #f5c6cb;
}

.success-message {
  background: #d4edda;
  color: #155724;
  padding: 12px 15px;
  border-radius: 6px;
  margin-top: 15px;
  border: 1px solid #c3e6cb;
}

.products-section {
  background: white;
  padding: 30px;
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 25px;
  flex-wrap: wrap;
  gap: 15px;
}

.section-header h2 {
  color: #2c3e50;
  margin: 0;
  font-size: 1.5rem;
}

.filter-select {
  padding: 8px 12px;
  border: 2px solid #e0e0e0;
  border-radius: 6px;
  background: white;
  font-size: 14px;
}

.loading-state {
  text-align: center;
  padding: 60px 20px;
  color: #7f8c8d;
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #7f8c8d;
}

.empty-state .icon-products {
  font-size: 3rem;
  margin-bottom: 15px;
  opacity: 0.5;
}

.products-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 25px;
}

.product-card {
  border: 1px solid #e0e0e0;
  border-radius: 12px;
  overflow: hidden;
  transition: all 0.3s ease;
  background: white;
}

.product-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 25px rgba(0,0,0,0.15);
}

.product-card.free-product {
  border-left: 4px solid #27ae60;
}

.product-card.public-free {
  border: 2px solid #27ae60;
}

.product-image {
  position: relative;
  width: 100%;
  height: 200px;
  background: #f8f9fa;
  overflow: hidden;
}

.product-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.product-card:hover .product-image img {
  transform: scale(1.05);
}

.no-image {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #7f8c8d;
  font-size: 0.9rem;
  gap: 8px;
}

.free-badge {
  position: absolute;
  top: 10px;
  right: 10px;
  background: #27ae60;
  color: white;
  padding: 6px 12px;
  border-radius: 15px;
  font-size: 0.7rem;
  font-weight: bold;
  text-transform: uppercase;
}

.product-info {
  padding: 20px;
}

.product-info h3 {
  margin: 0 0 8px 0;
  color: #2c3e50;
  font-size: 1.2rem;
  line-height: 1.3;
}

.product-category {
  color: #7f8c8d;
  font-size: 0.9rem;
  margin: 0 0 10px 0;
  text-transform: capitalize;
}

.product-description {
  color: #5d6d7e;
  font-size: 0.9rem;
  margin: 0 0 15px 0;
  line-height: 1.4;
}

.product-pricing {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 15px 0;
  flex-wrap: wrap;
}

.price-free {
  font-size: 1.5rem;
  font-weight: bold;
  color: #27ae60;
}

.price-normal {
  font-size: 1.2rem;
  font-weight: bold;
  color: #2c3e50;
}

.original-price {
  text-decoration: line-through;
  color: #7f8c8d;
  font-size: 0.9rem;
}

.product-meta {
  display: flex;
  justify-content: space-between;
  margin: 10px 0;
  font-size: 0.85rem;
  color: #7f8c8d;
}

.free-status {
  margin: 10px 0;
}

.status-public,
.status-private {
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 0.7rem;
  font-weight: bold;
  text-transform: uppercase;
}

.status-public {
  background: #d4edda;
  color: #155724;
}

.status-private {
  background: #fff3cd;
  color: #856404;
}

.image-count {
  display: flex;
  align-items: center;
  gap: 5px;
  color: #7f8c8d;
  font-size: 0.8rem;
  margin-top: 8px;
}

.product-actions {
  padding: 15px 20px 20px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  border-top: 1px solid #f0f0f0;
}

.load-more-section {
  text-align: center;
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid #eee;
}

/* Icons */
.icon-info::before { content: "ℹ️"; }
.icon-lock::before { content: "🔒"; }
.icon-products::before { content: "📦"; }
.icon-no-image::before { content: "🖼️"; }
.icon-images::before { content: "🖼️"; }

/* Responsive Design */
@media (max-width: 768px) {
  .container {
    padding: 0 15px;
  }
  
  .form-row {
    grid-template-columns: 1fr;
    gap: 0;
  }
  
  .add-product-section,
  .products-section {
    padding: 20px;
  }
  
  .section-header {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .products-grid {
    grid-template-columns: 1fr;
  }
  
  .product-actions {
    flex-direction: column;
  }
  
  .product-actions .btn {
    width: 100%;
  }
  
  .free-options {
    margin-left: 0;
  }
}

@media (max-width: 480px) {
  .admin-header h1 {
    font-size: 1.5rem;
  }
  
  .admin-header p {
    font-size: 0.9rem;
  }
  
  .image-preview {
    justify-content: center;
  }
  
  .preview-item {
    width: 80px;
    height: 80px;
  }
}
</style>