document.addEventListener('DOMContentLoaded', () => {
    // Confirmación de inicio en consola
    console.log('BK FIX STORE - Web cargada correctamente.');

    // Evento para el botón de Instagram
    const instagramBtn = document.querySelector('.instagram-btn');
    if (instagramBtn) {
        instagramBtn.addEventListener('click', () => {
            console.log('Redirigiendo a perfil oficial de Instagram de BK FIX STORE...');
        });
    }

    // Eventos para botones de agregar al carrito
    const cartButtons = document.querySelectorAll('.btn-cart');
    cartButtons.forEach((button) => {
        button.addEventListener('click', (e) => {
            const productTitle = e.target.closest('.product-card').querySelector('h3').innerText;
            alert(`¡${productTitle} agregado al carrito!`);
        });
    });
});