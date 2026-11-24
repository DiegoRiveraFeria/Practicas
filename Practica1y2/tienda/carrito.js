//leer de localStorage con la llave exacta que usa Cart.js ('cart')
const datosGuardados = localStorage.getItem('cart');
const productos = JSON.parse(datosGuardados) || [];

//agarrar los elementos de carrito.html
const divVacio = document.getElementById('carrito-vacio');
const divContenido = document.getElementById('contenido-carrito');
const tablaCuerpo = document.getElementById('tabla-productos');
const textoSubtotal = document.getElementById('subtotal-compra');
const textoIva = document.getElementById('iva-compra');
const textoTotal = document.getElementById('total-general');
const btnFinalizar = document.getElementById('btn-finalizar');
const seccionCheckout = document.getElementById('seccion-checkout');

//validar si el carrito está vacío (PRACTICA-14)
if (productos.length === 0) {
  divVacio.style.display = 'block';
  divContenido.style.display = 'none';
} else {
  divVacio.style.display = 'none';
  divContenido.style.display = 'block';

  let sumaSubtotales = 0;

  //recorrer los productos y llenar la tabla (PRACTICA-12)
  for (let i = 0; i < productos.length; i++) {
    const item = productos[i];

    const nombre = item.name || item.title || item.nombre;
    const precio = Number(item.price);
    const cantidad = Number(item.quantity);
    const subtotal = precio * cantidad;

    sumaSubtotales = sumaSubtotales + subtotal;

    tablaCuerpo.innerHTML += `
      <tr>
        <td>${nombre}</td>
        <td>$${precio.toFixed(2)}</td>
        <td>${cantidad}</td>
        <td>$${subtotal.toFixed(2)}</td>
      </tr>
    `;
  }

  //calculo del IVA (16%) y Total General (PRACTICA-13)
  const iva = sumaSubtotales * 0.16;
  const totalGeneral = sumaSubtotales + iva;

  textoSubtotal.textContent = sumaSubtotales.toFixed(2);
  textoIva.textContent = iva.toFixed(2);
  textoTotal.textContent = totalGeneral.toFixed(2);
}
btnFinalizar.addEventListener('click', function () {
  seccionCheckout.style.display = 'block';
  seccionCheckout.scrollIntoView({ behavior: 'smooth' });
});
