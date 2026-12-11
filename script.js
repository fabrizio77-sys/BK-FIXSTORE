document.addEventListener('DOMContentLoaded', () => {
    // Número de WhatsApp de BK FIX STORE (código país + área + número, sin '+' ni espacios)
    const WHATSAPP_NUMBER = '5493865228991';

    // Costos de envío en Concepción, Tucumán y alrededores
    const STORE_SHIPPING_COSTS = {
        'Dentro de Concepción': 1500,
        'Alrededores de Concepción': 0
    };

    const STORAGE_CART_KEY = 'bk_fixstore_cart_v1';
    const STORAGE_CHECKOUT_KEY = 'bk_fixstore_checkout_v1';

    const cartButtons = document.querySelectorAll('.btn-cart');
    let cart = [];

    // 1. Contador / widget flotante del carrito
    let badgeCounter = document.querySelector('#cart-count, .cart-count');
    let floatingWidget = document.getElementById('bk-cart-widget');

    if (!floatingWidget) {
        floatingWidget = document.createElement('button');
        floatingWidget.type = 'button';
        floatingWidget.id = 'bk-cart-widget';
        floatingWidget.setAttribute('aria-label', 'Abrir resumen del carrito');
        floatingWidget.setAttribute('aria-live', 'polite');
        floatingWidget.innerHTML = `
            <i class="fa-solid fa-cart-shopping" aria-hidden="true"></i>
            <span>Carrito: <strong id="${badgeCounter ? 'bk-widget-count' : 'cart-count'}">0</strong></span>
            <span class="cart-divider">|</span>
            <span id="cart-total">$0</span>
        `;
        document.body.appendChild(floatingWidget);
    }

    const widgetCountEl = floatingWidget.querySelector('strong');
    const totalDisplay = document.getElementById('cart-total');

    // 2. Notificación toast
    const toast = document.createElement('div');
    toast.id = 'bk-cart-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);

    // 3. Modal de resumen del carrito
    const modal = document.createElement('div');
    modal.id = 'bk-cart-modal';
    modal.className = 'bk-modal-backdrop';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'bk-modal-title');
    modal.innerHTML = `
        <div class="bk-modal-card">
            <div class="bk-modal-header">
                <h3 id="bk-modal-title"><i class="fa-solid fa-bag-shopping" aria-hidden="true"></i> Resumen de Pedido - BK FIX STORE</h3>
                <button type="button" id="bk-close-modal" class="bk-close-btn" aria-label="Cerrar resumen">
                    <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                </button>
            </div>
            <div id="bk-cart-items" class="bk-cart-items"></div>
            <div class="bk-modal-footer">
                <div class="bk-customer-fields">
                    <div class="bk-field-group">
                        <label for="bk-customer-name">Tu nombre <span class="bk-optional">(opcional)</span></label>
                        <input type="text" id="bk-customer-name" placeholder="Ej. Juan Carlos" autocomplete="name">
                    </div>
                    <div class="bk-field-group">
                        <label for="bk-delivery-method">Entrega <span class="bk-optional">(opcional)</span></label>
                        <select id="bk-delivery-method">
                            <option value="">A coordinar</option>
                            <option value="Retiro en local">Retiro en local</option>
                            <option value="Envío a domicilio">Envío a domicilio</option>
                        </select>
                    </div>
                    <div class="bk-field-group bk-field-full" id="bk-store-group" style="display: none;">
                        <label for="bk-delivery-store">Zona de envío <span class="bk-optional">(opcional)</span></label>
                        <select id="bk-delivery-store">
                            <option value="">Seleccionar zona (a coordinar)</option>
                            <option value="Dentro de Concepción">Dentro de Concepción (+$1.000)</option>
                            <option value="Alrededores de Concepción">Alrededores de Concepción (a coordinar)</option>
                        </select>
                    </div>
                    <div class="bk-field-group bk-field-full" id="bk-address-group" style="display: none;">
                        <label for="bk-delivery-address">Dirección de envío <span class="bk-optional">(opcional)</span></label>
                        <input type="text" id="bk-delivery-address" placeholder="Calle, altura, barrio o referencias" autocomplete="street-address">
                    </div>
                    <div class="bk-field-group bk-field-full">
                        <label for="bk-payment-method">Método de pago <span class="bk-optional">(opcional)</span></label>
                        <select id="bk-payment-method">
                            <option value="">A coordinar</option>
                            <option value="Efectivo">Efectivo</option>
                            <option value="Transferencia">Transferencia</option>
                            <option value="Tarjeta">Tarjeta</option>
                        </select>
                    </div>
                </div>
                <div class="bk-cart-summary-row">
                    <span>Total estimado:</span>
                    <strong id="bk-modal-total">$0</strong>
                </div>
                <div class="bk-modal-actions">
                    <button type="button" id="bk-clear-cart" class="bk-btn-secondary">
                        <i class="fa-solid fa-trash" aria-hidden="true"></i> Vaciar
                    </button>
                    <button type="button" id="bk-send-whatsapp" class="bk-btn-whatsapp">
                        <i class="fa-brands fa-whatsapp" aria-hidden="true"></i> Pedir por WhatsApp
                    </button>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    const itemsContainer = document.getElementById('bk-cart-items');
    const modalTotalEl = document.getElementById('bk-modal-total');
    const closeModalBtn = document.getElementById('bk-close-modal');
    const clearCartBtn = document.getElementById('bk-clear-cart');
    const sendWhatsappBtn = document.getElementById('bk-send-whatsapp');
    const customerNameInput = document.getElementById('bk-customer-name');
    const deliveryMethodSelect = document.getElementById('bk-delivery-method');
    const storeGroup = document.getElementById('bk-store-group');
    const deliveryStoreSelect = document.getElementById('bk-delivery-store');
    const addressGroup = document.getElementById('bk-address-group');
    const deliveryAddressInput = document.getElementById('bk-delivery-address');
    const paymentMethodSelect = document.getElementById('bk-payment-method');

    // 4. Buscador y filtro por categorías del catálogo
    const searchInput = document.getElementById('bk-search-input');
    const clearSearchBtn = document.getElementById('bk-clear-search');
    const filterButtons = document.querySelectorAll('.filter-btn');
    const productCards = document.querySelectorAll('.product-grid .product-card');
    const productGrid = document.querySelector('.product-grid');

    let activeCategory = 'todos';
    let noResultsEl = null;
    let toastTimeout;

    if (productGrid && !document.getElementById('bk-no-results')) {
        noResultsEl = document.createElement('p');
        noResultsEl.id = 'bk-no-results';
        noResultsEl.className = 'bk-no-results';
        noResultsEl.textContent = 'No encontramos productos que coincidan con tu búsqueda o categoría.';
        noResultsEl.style.display = 'none';
        productGrid.appendChild(noResultsEl);
    }

    function normalizeText(value) {
        return (value || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim();
    }

    function updateClearButtonVisibility() {
        if (!clearSearchBtn || !searchInput) return;
        clearSearchBtn.style.display = searchInput.value.length > 0 ? 'inline-flex' : 'none';
    }

    function applyCatalogFilters() {
        updateClearButtonVisibility();
        const query = normalizeText(searchInput?.value);
        let visibleCount = 0;

        productCards.forEach((card) => {
            const cardCategory = normalizeText(card.dataset.category || 'todos');
            const cardText = normalizeText(card.textContent);

            const matchesCategory = activeCategory === 'todos' || cardCategory === activeCategory;
            const matchesQuery = !query || cardText.includes(query);

            const shouldShow = matchesCategory && matchesQuery;
            card.style.display = shouldShow ? '' : 'none';
            if (shouldShow) {
                visibleCount += 1;
            }
        });

        if (noResultsEl) {
            noResultsEl.style.display = visibleCount === 0 ? 'block' : 'none';
        }
    }

    function saveCartToStorage() {
        try {
            localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
        } catch (err) {
            // Ignorar si localStorage no está disponible
        }
    }

    function saveCheckoutToStorage() {
        try {
            const payload = {
                name: customerNameInput?.value || '',
                delivery: deliveryMethodSelect?.value || '',
                store: deliveryStoreSelect?.value || '',
                address: deliveryAddressInput?.value || '',
                payment: paymentMethodSelect?.value || ''
            };
            localStorage.setItem(STORAGE_CHECKOUT_KEY, JSON.stringify(payload));
        } catch (err) {
            // Ignorar si localStorage no está disponible
        }
    }

    function loadStateFromStorage() {
        try {
            const rawCart = localStorage.getItem(STORAGE_CART_KEY);
            if (rawCart) {
                const parsedCart = JSON.parse(rawCart);
                if (Array.isArray(parsedCart)) {
                    cart = parsedCart
                        .filter((item) => item && typeof item.title === 'string')
                        .map((item) => ({
                            title: item.title,
                            price: Number(item.price) || 0,
                            quantity: Math.max(1, Number(item.quantity) || 1)
                        }));
                }
            }

            const rawCheckout = localStorage.getItem(STORAGE_CHECKOUT_KEY);
            if (rawCheckout) {
                const checkout = JSON.parse(rawCheckout);
                if (checkout && typeof checkout === 'object') {
                    if (customerNameInput && typeof checkout.name === 'string') {
                        customerNameInput.value = checkout.name;
                    }
                    if (deliveryMethodSelect && typeof checkout.delivery === 'string') {
                        deliveryMethodSelect.value = checkout.delivery;
                    }
                    if (deliveryStoreSelect && typeof checkout.store === 'string') {
                        deliveryStoreSelect.value = checkout.store;
                    }
                    if (deliveryAddressInput && typeof checkout.address === 'string') {
                        deliveryAddressInput.value = checkout.address;
                    }
                    if (paymentMethodSelect && typeof checkout.payment === 'string') {
                        paymentMethodSelect.value = checkout.payment;
                    }
                }
            }
        } catch (err) {
            cart = [];
        }
    }

    function getShippingCost() {
        if (deliveryMethodSelect?.value !== 'Envío a domicilio') {
            return 0;
        }
        const selectedStore = deliveryStoreSelect?.value || '';
        return Number(STORE_SHIPPING_COSTS[selectedStore]) || 0;
    }

    function toggleAddressField() {
        if (!addressGroup || !deliveryMethodSelect) return;
        const isDelivery = deliveryMethodSelect.value === 'Envío a domicilio';
        addressGroup.style.display = isDelivery ? 'flex' : 'none';
        if (storeGroup) {
            storeGroup.style.display = isDelivery ? 'flex' : 'none';
        }
    }

    function parsePrice(priceText) {
        if (!priceText) return 0;
        const cleaned = priceText.replace(/[^0-9]/g, '');
        return Number(cleaned) || 0;
    }

    function formatCurrency(amount) {
        return '$' + amount.toLocaleString('es-AR');
    }

    function showToast(message) {
        toast.textContent = message;
        toast.classList.add('show');
        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => {
            toast.classList.remove('show');
        }, 2200);
    }

    function openModal() {
        toggleAddressField();
        renderCartModal();
        modal.classList.add('open');
        document.body.style.overflow = 'hidden';
    }

    function closeModal() {
        modal.classList.remove('open');
        document.body.style.overflow = '';
    }

    function buildWhatsAppMessage(itemsSubtotal, shippingCost, grandTotal) {
        const customerName = customerNameInput?.value.trim() || '';
        const deliveryMethod = deliveryMethodSelect?.value.trim() || '';
        const deliveryStore = deliveryStoreSelect?.value.trim() || '';
        const deliveryAddress = deliveryAddressInput?.value.trim() || '';
        const paymentMethod = paymentMethodSelect?.value.trim() || '';

        const lines = [
            '¡Hola *BK FIX STORE*! Quiero realizar el siguiente pedido:'
        ];

        if (customerName) {
            lines.push(`*Cliente:* ${customerName}`);
        }

        if (deliveryMethod) {
            lines.push(`*Entrega:* ${deliveryMethod}`);
        }

        if (deliveryMethod === 'Envío a domicilio') {
            if (deliveryStore) {
                if (shippingCost > 0) {
                    lines.push(`*Zona de envío:* ${deliveryStore} (${formatCurrency(shippingCost)})`);
                } else {
                    lines.push(`*Zona de envío:* ${deliveryStore} (a coordinar)`);
                }
            }
            if (deliveryAddress) {
                lines.push(`*Dirección:* ${deliveryAddress}`);
            }
        }

        if (paymentMethod) {
            lines.push(`*Pago:* ${paymentMethod}`);
        }

        lines.push('');

        cart.forEach((item, index) => {
            const subtotal = item.price * item.quantity;
            lines.push(
                `${index + 1}. *${item.title}* x${item.quantity} — ${formatCurrency(subtotal)}`
            );
        });

        lines.push('');
        lines.push(`*Subtotal productos:* ${formatCurrency(itemsSubtotal)}`);
        if (shippingCost > 0) {
            lines.push(`*Envío:* ${formatCurrency(shippingCost)}`);
        } else if (deliveryMethod === 'Envío a domicilio' && deliveryStore === 'Alrededores de Concepción') {
            lines.push('*Envío:* A coordinar');
        }
        lines.push(`*Total:* ${formatCurrency(grandTotal)}`);

        return lines.join('\n');
    }

    function sendOrderToWhatsApp() {
        if (cart.length === 0) {
            showToast('Tu carrito está vacío.');
            return;
        }

        const itemsSubtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);
        const shippingCost = getShippingCost();
        const grandTotal = itemsSubtotal + shippingCost;
        const message = buildWhatsAppMessage(itemsSubtotal, shippingCost, grandTotal);
        const cleanNumber = WHATSAPP_NUMBER.replace(/[^0-9]/g, '');
        const url = `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;

        window.open(url, '_blank', 'noopener,noreferrer');
    }

    function renderCartModal() {
        const itemsSubtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);
        const shippingCost = cart.length > 0 ? getShippingCost() : 0;
        const grandTotal = itemsSubtotal + shippingCost;
        modalTotalEl.textContent = formatCurrency(grandTotal);

        if (cart.length === 0) {
            itemsContainer.innerHTML = `
                <p class="bk-empty-cart">Todavía no agregaste productos al carrito.</p>
            `;
            sendWhatsappBtn.disabled = true;
            return;
        }

        sendWhatsappBtn.disabled = false;
        itemsContainer.innerHTML = cart
            .map(
                (item, index) => `
                <div class="bk-cart-item" data-index="${index}">
                    <div class="bk-item-info">
                        <strong>${item.title}</strong>
                        <span>${formatCurrency(item.price)} c/u</span>
                    </div>
                    <div class="bk-item-controls">
                        <button type="button" class="bk-qty-btn" data-action="decrease" aria-label="Restar cantidad">−</button>
                        <span class="bk-qty-value">${item.quantity}</span>
                        <button type="button" class="bk-qty-btn" data-action="increase" aria-label="Sumar cantidad">+</button>
                        <button type="button" class="bk-remove-btn" data-action="remove" aria-label="Eliminar producto">
                            <i class="fa-solid fa-trash-can" aria-hidden="true"></i>
                        </button>
                    </div>
                </div>
            `
            )
            .join('');
    }

    function updateCartUI(lastItemName) {
        const totalItems = cart.reduce((acc, item) => acc + item.quantity, 0);
        const itemsSubtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);
        const shippingCost = totalItems > 0 ? getShippingCost() : 0;
        const grandTotal = itemsSubtotal + shippingCost;

        if (widgetCountEl) {
            widgetCountEl.textContent = totalItems;
        }

        if (badgeCounter && badgeCounter !== widgetCountEl) {
            badgeCounter.textContent = totalItems;
        }

        if (totalDisplay) {
            totalDisplay.textContent = formatCurrency(grandTotal);
        }

        if (modal.classList.contains('open')) {
            renderCartModal();
        }

        saveCartToStorage();

        if (lastItemName) {
            showToast(`Agregado: ${lastItemName} (${totalItems} en carrito)`);
        }
    }

    // Eventos del buscador y filtros
    searchInput?.addEventListener('input', applyCatalogFilters);

    searchInput?.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && searchInput.value.length > 0) {
            searchInput.value = '';
            applyCatalogFilters();
        }
    });

    clearSearchBtn?.addEventListener('click', () => {
        if (!searchInput) return;
        searchInput.value = '';
        applyCatalogFilters();
        searchInput.focus();
    });

    filterButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            activeCategory = normalizeText(btn.dataset.category || 'todos');
            filterButtons.forEach((b) => b.classList.toggle('active', b === btn));
            applyCatalogFilters();
        });
    });

    // Eventos en botones "Agregar al Carrito"
    cartButtons.forEach((button) => {
        button.addEventListener('click', () => {
            const card = button.closest('.product-card');
            const title = card?.querySelector('h3')?.textContent.trim() || 'Producto';
            const priceElement = card?.querySelector('.price strong') || card?.querySelector('.price');
            const unitPrice = parsePrice(priceElement?.textContent);

            const existingItem = cart.find((item) => item.title === title);
            if (existingItem) {
                existingItem.quantity += 1;
            } else {
                cart.push({
                    title,
                    price: unitPrice,
                    quantity: 1
                });
            }

            const originalHTML = button.innerHTML;
            button.disabled = true;
            button.innerHTML = `<i class="fa-solid fa-check" aria-hidden="true"></i> Agregado`;

            updateCartUI(title);

            setTimeout(() => {
                button.disabled = false;
                button.innerHTML = originalHTML;
            }, 900);
        });
    });

    // Guardar cambios en campos opcionales
    customerNameInput?.addEventListener('input', saveCheckoutToStorage);
    deliveryAddressInput?.addEventListener('input', saveCheckoutToStorage);
    paymentMethodSelect?.addEventListener('change', saveCheckoutToStorage);
    deliveryStoreSelect?.addEventListener('change', () => {
        saveCheckoutToStorage();
        updateCartUI();
    });
    deliveryMethodSelect?.addEventListener('change', () => {
        toggleAddressField();
        saveCheckoutToStorage();
        updateCartUI();
    });

    // Abrir y cerrar modal
    floatingWidget.addEventListener('click', openModal);

    document.querySelectorAll('#open-cart, .open-cart').forEach((trigger) => {
        trigger.addEventListener('click', (e) => {
            e.preventDefault();
            openModal();
        });
    });

    closeModalBtn.addEventListener('click', closeModal);

    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeModal();
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('open')) {
            closeModal();
        }
    });

    // Controles dentro de cada ítem del carrito
    itemsContainer.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-action]');
        if (!btn) return;

        const row = btn.closest('.bk-cart-item');
        const index = Number(row?.dataset.index);
        if (Number.isNaN(index) || !cart[index]) return;

        const action = btn.dataset.action;
        if (action === 'increase') {
            cart[index].quantity += 1;
        } else if (action === 'decrease') {
            cart[index].quantity -= 1;
            if (cart[index].quantity <= 0) {
                cart.splice(index, 1);
            }
        } else if (action === 'remove') {
            cart.splice(index, 1);
        }

        updateCartUI();
    });

    clearCartBtn.addEventListener('click', () => {
        cart.length = 0;
        updateCartUI();
        showToast('Carrito vaciado.');
    });

    sendWhatsappBtn.addEventListener('click', sendOrderToWhatsApp);

    // Oculta la imagen si algún archivo en /imag aún no fue subido o no carga
    document.querySelectorAll('.product-media img').forEach((img) => {
        img.addEventListener('error', () => {
            img.style.display = 'none';
        });
    });

    // Inicialización al cargar
    loadStateFromStorage();
    toggleAddressField();
    updateCartUI();
    applyCatalogFilters();
});
