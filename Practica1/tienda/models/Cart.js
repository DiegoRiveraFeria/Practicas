import { StorageService } from '../services/storageService.js';

const STORAGE_KEY = 'cart';

export class Cart {
  constructor() {
    this.items = StorageService.get(STORAGE_KEY) || [];
  }

  _persist() {
    StorageService.save(STORAGE_KEY, this.items);
  }

  
  addItem(product) {
    const existingItem = this.items.find(item => item.id === product.id);

    if (existingItem) {
      this.items = this.items.map(item =>
        item.id === product.id
          ? { ...item, quantity: item.quantity + (product.quantity || 1) }
          : item
      );
    } else {
      const newItem = { ...product, quantity: product.quantity || 1 };
      this.items = [...this.items, newItem]; 
    }

    this._persist();
    return this.getItems();
  }

  removeItem(productId) {
    this.items = this.items.filter(item => item.id !== productId);

    this._persist();
    return this.getItems();
  }

  updateQuantity(productId, quantity) {
    if (quantity <= 0) {
      return this.removeItem(productId);
    }

    this.items = this.items.map(item =>
      item.id === productId ? { ...item, quantity: quantity } : item
    );

    this._persist();
    return this.getItems();
  }

  getItems() {
    return this.items;
  }

  getTotal() {
    return this.items.reduce((total, item) => total + (item.price * item.quantity), 0);
  }

  
  clear() {
    this.items = [];
    this._persist();
    return this.getItems();
  }
}
