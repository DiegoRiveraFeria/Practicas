import { Cart } from './models/Cart.js';

const myCart = new Cart();


const productos = [
  {
    id: 1,
    nombre: "Audífonos inalámbricos",
    precio: 800.00,
    imagen: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&auto=format&fit=crop&q=60"
  },
  {
    id: 2,
    nombre: "Teclado negro mecánico",
    precio: 300.00,
    imagen: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=500&auto=format&fit=crop&q=60"
  },
  {
    id: 3,
    nombre: "Audífonos blancos de diadema",
    precio: 800.00,
    imagen: "https://images.unsplash.com/photo-1484704849700-f032a568e944?w=500&auto=format&fit=crop&q=60"
  },
  {
    id: 4,
    nombre: "Teclado blanco minimalista",
    precio: 300.00,
    imagen: "https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?w=500&auto=format&fit=crop&q=60"
  },
  {
    id: 5,
    nombre: "Mouse inalámbrico",
    precio: 250.00,
    imagen: "https://picsum.photos/seed/producto5/500/400"
  },
  {
    id: 6,
    nombre: "Monitor 24 pulgadas",
    precio: 2500.00,
    imagen: "https://picsum.photos/seed/producto6/500/400"
  },
  {
    id: 7,
    nombre: "Webcam HD",
    precio: 450.00,
    imagen: "https://picsum.photos/seed/producto7/500/400"
  },
  {
    id: 8,
    nombre: "Bocina bluetooth",
    precio: 600.00,
    imagen: "https://picsum.photos/seed/producto8/500/400"
  },
  {
    id: 9,
    nombre: "Mochila para laptop",
    precio: 520.00,
    imagen: "https://picsum.photos/seed/producto9/500/400"
  },
  {
    id: 10,
    nombre: "Soporte para laptop",
    precio: 350.00,
    imagen: "https://picsum.photos/seed/producto10/500/400"
  }
];


const catalogoContainer = document.getElementById('catalogoContainer');
const badge = document.getElementById('cart-badge');
const openCartBtn = document.getElementById('open-cart-btn');
const closeCartBtn = document.getElementById('close-cart-btn');
const cartPanel = document.getElementById('cart-panel');
const cartItemsContainer = document.getElementById('cart-items');
const cartTotal = document.getElementById('cart-total');


const renderizarProductos = (listaProductos) => {
  catalogoContainer.innerHTML = listaProductos.map(producto => `
    <div class="card">
      <img src="${producto.imagen}" alt="${producto.nombre}">
      <div class="product-name">${producto.nombre}</div>
      <span>$${producto.precio.toFixed(2)}</span>
      <button class="btn-add" data-id="${producto.id}">Agregar al carrito</button>
    </div>
  `).join('');
};


const actualizarContador = () => {
  badge.textContent = myCart.getItems()
    .reduce((total, item) => total + item.quantity, 0);
};


const renderizarCarrito = () => {
  const items = myCart.getItems();

  if (items.length === 0) {
    cartItemsContainer.innerHTML = '<p class="cart-empty">Tu carrito está vacío</p>';
  } else {
    cartItemsContainer.innerHTML = items.map(item => `
      <div class="cart-item">
        <img src="${item.image}" alt="${item.name}">
        <div class="cart-item-info">
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-price">$${item.price.toFixed(2)}</div>
          <div class="cart-item-controls">
            <button class="btn-qty" data-action="decrease" data-id="${item.id}">−</button>
            <span class="qty">${item.quantity}</span>
            <button class="btn-qty" data-action="increase" data-id="${item.id}">+</button>
            <button class="btn-delete" data-action="delete" data-id="${item.id}" aria-label="Eliminar">🗑</button>
          </div>
        </div>
      </div>
    `).join('');
  }

  cartTotal.textContent = `$${myCart.getTotal().toFixed(2)}`;
};

const actualizarVista = () => {
  actualizarContador();
  renderizarCarrito();
};


catalogoContainer.addEventListener('click', (e) => {
  const btn = e.target.closest('.btn-add');
  if (!btn) return;

  const producto = productos.find(p => p.id === Number(btn.dataset.id));

  myCart.addItem({
    id: producto.id,
    name: producto.nombre,
    price: producto.precio,
    image: producto.imagen
  });

  actualizarVista();
});

cartItemsContainer.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;

  const id = Number(btn.dataset.id);
  const item = myCart.getItems().find(i => i.id === id);
  if (!item) return;

  if (btn.dataset.action === 'increase') {
    myCart.updateQuantity(id, item.quantity + 1);
  } else if (btn.dataset.action === 'decrease') {
    myCart.updateQuantity(id, item.quantity - 1);
  } else if (btn.dataset.action === 'delete') {
    myCart.removeItem(id);
  }

  actualizarVista();
});

openCartBtn.addEventListener('click', () => {
  cartPanel.classList.add('open');
});

closeCartBtn.addEventListener('click', () => {
  cartPanel.classList.remove('open');
});


renderizarProductos(productos);
actualizarVista();
