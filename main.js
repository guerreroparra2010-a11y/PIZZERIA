document.addEventListener('DOMContentLoaded', () => {
    // Header scroll effect
    const header = document.querySelector('.glass-header');
    
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });

    // Intersection Observer for scroll animations (fade in menu cards)
    const menuCards = document.querySelectorAll('.menu-card');
    
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    menuCards.forEach((card, index) => {
        // Initial state for animation
        card.style.opacity = '0';
        card.style.transform = 'translateY(30px)';
        // Stagger the animation
        card.style.transition = `all 0.6s cubic-bezier(0.4, 0, 0.2, 1) ${index * 0.15}s`;
        observer.observe(card);
    });

    // Mobile menu toggle
    const mobileBtn = document.querySelector('.mobile-menu-btn');
    const nav = document.querySelector('nav');
    
    if (mobileBtn && nav) {
        mobileBtn.addEventListener('click', () => {
            nav.classList.toggle('active');
            
            // Cambiar el icono de hamburguesa a X
            const icon = mobileBtn.querySelector('i');
            if (nav.classList.contains('active')) {
                icon.classList.remove('fa-bars');
                icon.classList.add('fa-xmark');
            } else {
                icon.classList.remove('fa-xmark');
                icon.classList.add('fa-bars');
            }
        });
    }

    // Helper para cargar el carrito de forma segura y limpiar datos corruptos
    const loadCart = () => {
        try {
            let loaded = JSON.parse(localStorage.getItem('delicius_cart')) || [];
            if (!Array.isArray(loaded)) loaded = [];
            // Limpiar ítems con precios o cantidades inválidas (NaN o null)
            loaded = loaded.filter(item => item && typeof item.name === 'string' && typeof item.price === 'number' && !isNaN(item.price) && typeof item.quantity === 'number' && !isNaN(item.quantity));
            return loaded;
        } catch (e) {
            return [];
        }
    };

    // --- Lógica del Carrito de Compras ---
    let cart = loadCart();
    
    const cartIcon = document.getElementById('cart-icon');
    const cartSidebar = document.getElementById('cart-sidebar');
    const closeCartBtn = document.getElementById('close-cart');
    const cartOverlay = document.getElementById('cart-overlay');
    const cartItemsContainer = document.getElementById('cart-items');
    const cartCount = document.getElementById('cart-count');
    const cartTotalPrice = document.getElementById('cart-total-price');
    const btnCheckout = document.getElementById('btn-checkout');
    let globalAudioContext = null;

    // Función para reproducir sonido de confirmación ("Coin" sound)
    const playCartSound = () => {
        try {
            if (!globalAudioContext) {
                const AudioContext = window.AudioContext || window.webkitAudioContext;
                if (!AudioContext) return;
                globalAudioContext = new AudioContext();
            }
            // Resume if suspended (browser autoplay policy)
            if (globalAudioContext.state === 'suspended') {
                globalAudioContext.resume();
            }
            
            const ctx = globalAudioContext;
            const osc = ctx.createOscillator();
            const gainNode = ctx.createGain();
            
            osc.connect(gainNode);
            gainNode.connect(ctx.destination);
            
            osc.type = 'sine';
            osc.frequency.setValueAtTime(987.77, ctx.currentTime); // B5
            osc.frequency.setValueAtTime(1318.51, ctx.currentTime + 0.1); // E6
            
            gainNode.gain.setValueAtTime(0, ctx.currentTime);
            gainNode.gain.linearRampToValueAtTime(0.4, ctx.currentTime + 0.02);
            gainNode.gain.setValueAtTime(0.4, ctx.currentTime + 0.1);
            gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
            
            osc.start(ctx.currentTime);
            osc.stop(ctx.currentTime + 0.4);
        } catch (e) {
            console.error("Audio error", e);
        }
    };

    // Función para mostrar notificaciones (Toast)
    const showToast = (message, undoCallback = null) => {
        const toastContainer = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = 'toast';
        
        let undoHtml = '';
        if (undoCallback) {
            undoHtml = `<a href="#" class="undo-btn" style="color: #dc3545; text-decoration: underline; font-size: 0.85rem; margin-top: 4px;">(Deshacer)</a>`;
        }

        toast.innerHTML = `
            <i class="fa-solid fa-cart-shopping"></i> 
            <span style="display: flex; flex-direction: column;">
                <span>${message}</span>
                <div style="display: flex; gap: 10px;">
                    <a href="#" onclick="document.getElementById('cart-sidebar').classList.add('active'); document.getElementById('cart-overlay').classList.add('active'); return false;" style="color: #000; text-decoration: underline; font-size: 0.85rem; margin-top: 4px;">(Ver carrito)</a>
                    ${undoHtml}
                </div>
            </span>
        `;
        
        toastContainer.appendChild(toast);
        playCartSound(); // Reproducir sonido al mostrar
        
        if (undoCallback) {
            const undoBtn = toast.querySelector('.undo-btn');
            if (undoBtn) {
                undoBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    undoCallback();
                    toast.remove(); // Quitar el toast al deshacer
                });
            }
        }
        
        // Disparar animación de entrada
        setTimeout(() => toast.classList.add('show'), 10);
        
        // Remover después de 4 segundos
        setTimeout(() => {
            if (toastContainer.contains(toast)) {
                toast.classList.remove('show');
                setTimeout(() => {
                    if (toastContainer.contains(toast)) {
                        toast.remove();
                    }
                }, 300); // Esperar a que termine la transición
            }
        }, 4000);
    };

    // Abrir/Cerrar carrito
    const toggleCart = (e) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (!cartSidebar) return;
        
        // Intentar actualizar la UI antes de abrir, pero si falla, no bloquear la apertura
        try {
            if (!cartSidebar.classList.contains('active')) {
                cart = loadCart();
                updateCartUI();
            }
        } catch (err) {
            console.error("Error al actualizar UI del carrito:", err);
        }
        
        cartSidebar.classList.toggle('active');
        if (cartOverlay) cartOverlay.classList.toggle('active');
    };
    
    if (cartIcon) cartIcon.addEventListener('click', toggleCart);
    if (closeCartBtn) closeCartBtn.addEventListener('click', toggleCart);
    if (cartOverlay) cartOverlay.addEventListener('click', toggleCart);
    
    // Añadir al carrito
    const addToCartButtons = document.querySelectorAll('.add-to-cart-btn');
    addToCartButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const name = btn.getAttribute('data-name');
            const price = parseInt(btn.getAttribute('data-price'));
            
            // Recargar carrito desde localStorage por si se modificó en otra pestaña
            cart = loadCart();
            
            const existingItem = cart.find(item => item.name === name);
            if (existingItem) {
                existingItem.quantity += 1;
            } else {
                cart.push({ name, price, quantity: 1 });
            }
            
            updateCartUI();
            
            // Mostrar notificación visual con opción de deshacer
            showToast(`¡${name} agregada al carrito!`, () => {
                cart = loadCart();
                const index = cart.findIndex(item => item.name === name);
                if (index !== -1) {
                    if (cart[index].quantity > 1) {
                        cart[index].quantity -= 1;
                    } else {
                        cart.splice(index, 1);
                    }
                    updateCartUI();
                }
            });
            
            // Pequeña animación en el icono del carrito
            if (cartIcon) {
                cartIcon.style.transform = 'scale(1.2)';
                setTimeout(() => cartIcon.style.transform = 'scale(1)', 200);
            }
        });
    });
    
    // Actualizar la interfaz del carrito
    const updateCartUI = () => {
        if (!cartItemsContainer) return;
        cartItemsContainer.innerHTML = '';
        let total = 0;
        let count = 0;
        
        cart.forEach((item, index) => {
            total += item.price * item.quantity;
            count += item.quantity;
            
            const itemElement = document.createElement('div');
            itemElement.classList.add('cart-item');
            itemElement.innerHTML = `
                <div class="cart-item-info">
                    <h4>${item.name}</h4>
                    <p style="font-size: 0.9rem; color: #aaa;">$${item.price.toLocaleString('es-CO')} x ${item.quantity} = <strong style="color: var(--primary-color);">$${(item.price * item.quantity).toLocaleString('es-CO')} COP</strong></p>
                </div>
                <div class="cart-item-actions">
                    <button class="qty-btn minus" data-name="${item.name}">-</button>
                    <span>${item.quantity}</span>
                    <button class="qty-btn plus" data-name="${item.name}">+</button>
                    <button class="remove-item" data-name="${item.name}"><i class="fa-solid fa-trash"></i></button>
                </div>
            `;
            cartItemsContainer.appendChild(itemElement);
        });
        
        if (cartCount) cartCount.textContent = count;
        if (cartTotalPrice) cartTotalPrice.textContent = `$${total.toLocaleString('es-CO')} COP`;
        
        localStorage.setItem('delicius_cart', JSON.stringify(cart));
        attachCartEvents();
    };
    
    // Inicializar UI si hay items cargados
    if(cart.length > 0) {
        updateCartUI();
    }
    
    // Manejar eventos de botones de cantidad y eliminar
    const attachCartEvents = () => {
        document.querySelectorAll('.qty-btn.plus').forEach(btn => {
            btn.addEventListener('click', () => {
                cart = loadCart();
                const name = btn.getAttribute('data-name');
                const item = cart.find(i => i.name === name);
                if (item) item.quantity += 1;
                updateCartUI();
            });
        });
        
        document.querySelectorAll('.qty-btn.minus').forEach(btn => {
            btn.addEventListener('click', () => {
                cart = loadCart();
                const name = btn.getAttribute('data-name');
                const itemIndex = cart.findIndex(i => i.name === name);
                if (itemIndex > -1) {
                    if (cart[itemIndex].quantity > 1) {
                        cart[itemIndex].quantity -= 1;
                    } else {
                        cart.splice(itemIndex, 1);
                    }
                }
                updateCartUI();
            });
        });
        
        document.querySelectorAll('.remove-item').forEach(btn => {
            btn.addEventListener('click', () => {
                cart = loadCart();
                const name = btn.getAttribute('data-name');
                cart = cart.filter(i => i.name !== name);
                updateCartUI();
            });
        });
    };
    
    // Escuchar cambios en el localStorage (para sincronizar entre pestañas abiertas)
    window.addEventListener('storage', (e) => {
        if (e.key === 'delicius_cart') {
            cart = loadCart();
            updateCartUI();
        }
    });
    
    // Añadir nota de domicilio dinámicamente si no existe
    const cartFooter = document.querySelector('.cart-footer');
    if (cartFooter && !document.getElementById('delivery-note')) {
        const deliveryNote = document.createElement('p');
        deliveryNote.id = 'delivery-note';
        deliveryNote.style = 'font-size: 0.85rem; color: var(--primary-color); text-align: center; margin-bottom: 10px; font-style: italic; font-weight: 500; letter-spacing: 0.5px;';
        deliveryNote.innerHTML = '<i class="fa-solid fa-motorcycle"></i> * No incluye el precio del domicilio';
        
        const btnCheckout = document.getElementById('btn-checkout');
        if (btnCheckout) {
            cartFooter.insertBefore(deliveryNote, btnCheckout);
        } else {
            cartFooter.appendChild(deliveryNote);
        }
    }

    // Añadir botón de "Vaciar Carrito" dinámicamente en el encabezado del carrito
    const cartHeader = document.querySelector('.cart-header');
    if (cartHeader && !document.getElementById('btn-empty-cart')) {
        const emptyBtn = document.createElement('button');
        emptyBtn.id = 'btn-empty-cart';
        emptyBtn.className = 'btn-secondary';
        emptyBtn.style = 'font-size: 0.8rem; padding: 0.4rem 0.8rem; border-color: #ff5252; color: #ff5252; transition: all 0.3s; border-radius: 8px; margin-right: auto; margin-left: 15px;';
        emptyBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i> Vaciar';
        
        emptyBtn.addEventListener('mouseover', () => {
            emptyBtn.style.backgroundColor = '#ff5252';
            emptyBtn.style.color = '#fff';
        });
        emptyBtn.addEventListener('mouseout', () => {
            emptyBtn.style.backgroundColor = 'transparent';
            emptyBtn.style.color = '#ff5252';
        });

        // Insertar después del título (h2)
        const h2 = cartHeader.querySelector('h2');
        if (h2) {
            cartHeader.insertBefore(emptyBtn, h2.nextSibling);
        } else {
            cartHeader.appendChild(emptyBtn);
        }
        
        emptyBtn.addEventListener('click', () => {
            if (cart.length === 0) {
                alert('El carrito ya está vacío.');
                return;
            }
            if (confirm('¿Estás seguro de que quieres vaciar todo el pedido?')) {
                cart = [];
                updateCartUI();
                
                // Mostrar notificación roja de carrito vacío
                const toastContainer = document.getElementById('toast-container');
                if(toastContainer) {
                    const toast = document.createElement('div');
                    toast.className = 'toast';
                    toast.style.backgroundColor = '#ff5252';
                    toast.style.color = '#fff';
                    toast.innerHTML = '<i class="fa-solid fa-trash-can"></i> <span>Carrito vaciado por completo</span>';
                    toastContainer.appendChild(toast);
                    
                    setTimeout(() => toast.classList.add('show'), 10);
                    setTimeout(() => {
                        toast.classList.remove('show');
                        setTimeout(() => toast.remove(), 300);
                    }, 3000);
                }
            }
        });
    }
    
    // Finalizar pedido redirigiendo a WhatsApp
    if (btnCheckout) {
        btnCheckout.addEventListener('click', () => {
            if (cart.length === 0) {
                alert('Tu carrito está vacío. ¡Añade algunas pizzas primero!');
                return;
            }
            
            let message = 'Hola Delicius Pizza, me gustaría pedir lo siguiente:%0A%0A';
            let total = 0;
            
            cart.forEach(item => {
                message += `- ${item.quantity}x ${item.name} ($${(item.price * item.quantity).toLocaleString('es-CO')})%0A`;
                total += item.price * item.quantity;
            });
            
            message += `%0A*Total: $${total.toLocaleString('es-CO')}*`;
            
            const waUrl = `https://wa.me/573219062173?text=${message}`;
            window.open(waUrl, '_blank');
        });
    }



    // --- Música Alegre de Inicio (10 segundos) ---
    const playHappyMusic = () => {
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return;
            const ctx = new AudioContext();
            
            // Notas para una melodía alegre tipo arpegio (Do Mayor)
            const notes = [
                261.63, 329.63, 392.00, 523.25,
                392.00, 329.63, 261.63, 392.00
            ]; 
            
            const noteDuration = 0.25; // 4 notas por segundo
            const startTime = ctx.currentTime;
            
            // 40 notas * 0.25 seg = 10 segundos exactos
            for (let i = 0; i < 40; i++) {
                const osc = ctx.createOscillator();
                const gainNode = ctx.createGain();
                
                osc.connect(gainNode);
                gainNode.connect(ctx.destination);
                
                osc.type = 'triangle'; // Sonido suave y alegre
                osc.frequency.value = notes[i % notes.length];
                
                const noteStart = startTime + i * noteDuration;
                
                // Envolvente de volumen para que no suene golpeado
                gainNode.gain.setValueAtTime(0, noteStart);
                gainNode.gain.linearRampToValueAtTime(0.1, noteStart + 0.05); // Volumen bajito (0.1)
                gainNode.gain.exponentialRampToValueAtTime(0.001, noteStart + noteDuration - 0.01);
                
                osc.start(noteStart);
                osc.stop(noteStart + noteDuration);
            }
        } catch (e) {
            console.error("Error al reproducir música:", e);
        }
    };

    // Políticas de navegadores bloquean el autoplay. 
    // Reproduciremos la música cuando el usuario vea o interactúe con el MENÚ.
    let musicPlayed = false;
    const tryPlayMusic = () => {
        if (!musicPlayed) {
            musicPlayed = true;
            playHappyMusic();
        }
    };

    const menuSection = document.getElementById('menu');
    if (menuSection) {
        // Opción 1: Si hace clic en el menú
        menuSection.addEventListener('click', tryPlayMusic);
        
        // Opción 2: Si el menú aparece en pantalla al bajar (scroll)
        const menuObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting && !musicPlayed) {
                    // Si el navegador lo permite (ya hubo interacción previa), sonará
                    musicPlayed = true;
                    playHappyMusic();
                }
            });
        }, { threshold: 0.3 }); // Cuando se vea el 30% del menú
        
        menuObserver.observe(menuSection);
    }

    // --- Lógica del formulario de reseñas ---
    // ============================================================
    // ELIGE UNO DE ESTOS SERVICIOS Y ACTÍVALO:
    //
    // OPCIÓN 1 - CallMeBot (GRATIS, ya lo intentaste)
    //   Requiere: Registrarte en api.callmebot.com y obtener tu API Key
    //   const SERVICIO = "callmebot";
    //   const CALLMEBOT_API_KEY = "TU_API_KEY";
    //
    // OPCIÓN 2 - UltraMsg (MÁS FÁCIL, 3 días gratis luego $)
    //   Requiere: Crear cuenta en ultramsg.com, obtener Instance ID y Token
    //   const SERVICIO = "ultramsg";
    //   const ULTRAMSG_INSTANCE = "TU_INSTANCE_ID";
    //   const ULTRAMSG_TOKEN    = "TU_TOKEN";
    //
    // OPCIÓN 3 - Green API (GRATIS hasta 200 mensajes al mes)
    //   Requiere: Crear cuenta en green-api.com, obtener Instance ID y Token
    //   const SERVICIO = "greenapi";
    //   const GREENAPI_INSTANCE = "TU_INSTANCE_ID";
    //   const GREENAPI_TOKEN    = "TU_TOKEN";
    //
    // OPCIÓN 4 - Abrir WhatsApp en segundo plano (SIN REGISTRO)
    //   No requiere nada. Abre WhatsApp invisible por 1 segundo y lo cierra.
    //   const SERVICIO = "wame";
    //
    // ============================================================

    const PHONE    = "573219906789"; // Número destino
    const SERVICIO = "wame";         // <-- CAMBIA ESTO por la opción que prefieras

    // Configuración CallMeBot
    const CALLMEBOT_API_KEY = "TU_API_KEY";

    // Configuración UltraMsg
    const ULTRAMSG_INSTANCE = "TU_INSTANCE_ID";
    const ULTRAMSG_TOKEN    = "TU_TOKEN";

    // Configuración Green API
    const GREENAPI_INSTANCE = "TU_INSTANCE_ID";
    const GREENAPI_TOKEN    = "TU_TOKEN";

    const showReviewToast = (message, isError = false) => {
        const toastContainer = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = `
            <i class="fa-solid ${isError ? 'fa-circle-xmark' : 'fa-check-circle'}" style="color: ${isError ? '#ff5252' : '#25d366'}; font-size: 1.5rem;"></i>
            <span style="font-size: 1.05rem;">${message}</span>
        `;
        toastContainer.appendChild(toast);
        playCartSound();
        setTimeout(() => toast.classList.add('show'), 10);
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    };

    const reviewForm = document.getElementById('review-form');
    if (reviewForm) {
        reviewForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const ratingSelected = document.querySelector('input[name="rating"]:checked');
            if (!ratingSelected) {
                alert('Por favor, califícanos con las estrellas antes de enviar.');
                return;
            }

            const reviewText = document.getElementById('review-text').value.trim();
            const ratingValue = ratingSelected.value;
            const stars = '⭐'.repeat(parseInt(ratingValue));
            const texto = `Nueva Reseña Delicius Pizza\nCalificación: ${stars} (${ratingValue}/5)\nComentario: ${reviewText}`;
            const textoCodificado = encodeURIComponent(texto);

            const submitBtn = reviewForm.querySelector('button[type="submit"]');
            const originalHTML = submitBtn.innerHTML;
            submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Enviando...';
            submitBtn.disabled = true;

            const onSuccess = () => {
                submitBtn.innerHTML = originalHTML;
                submitBtn.disabled = false;
                showReviewToast('✅ ¡Reseña enviada a nuestro WhatsApp!');
                reviewForm.reset();
                document.querySelectorAll('input[name="rating"]').forEach(s => s.checked = false);
            };

            const onError = () => {
                submitBtn.innerHTML = originalHTML;
                submitBtn.disabled = false;
                showReviewToast('❌ No se pudo enviar. Intenta de nuevo.', true);
            };

            // ---- SERVICIO ACTIVO ----
            if (SERVICIO === "callmebot") {
                // CallMeBot: gratis, requiere API Key
                const url = `https://api.callmebot.com/whatsapp.php?phone=${PHONE}&text=${textoCodificado}&apikey=${CALLMEBOT_API_KEY}`;
                fetch(url, { mode: 'no-cors' }).then(onSuccess).catch(onError);

            } else if (SERVICIO === "ultramsg") {
                // UltraMsg: 3 días gratis
                const url = `https://api.ultramsg.com/${ULTRAMSG_INSTANCE}/messages/chat`;
                fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: `token=${ULTRAMSG_TOKEN}&to=${PHONE}&body=${textoCodificado}`
                }).then(onSuccess).catch(onError);

            } else if (SERVICIO === "greenapi") {
                // Green API: gratis hasta 200 mensajes/mes
                const url = `https://api.green-api.com/waInstance${GREENAPI_INSTANCE}/sendMessage/${GREENAPI_TOKEN}`;
                fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ chatId: `${PHONE}@c.us`, message: texto })
                }).then(onSuccess).catch(onError);

            } else if (SERVICIO === "wame") {
                // Opción sin registro: abre WhatsApp en ventana pequeña invisible y lo cierra
                const waUrl = `https://wa.me/${PHONE}?text=${textoCodificado}`;
                const popup = window.open(waUrl, '_blank', 'width=1,height=1,left=-1000,top=-1000');
                setTimeout(() => {
                    if (popup) popup.close();
                    onSuccess();
                }, 2500);
            }
        });
    }
});
