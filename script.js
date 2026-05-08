document.addEventListener('DOMContentLoaded', () => {

    // Fix body scrolling on Safari
    document.documentElement.style.setProperty('overflow', 'hidden');
    document.body.style.overflow = 'hidden';

    // Debugging snippet
    if (window.innerHeight !== 852) {
        console.warn('Container not exactly 852px tall. Safari might scale viewport to fit.');
    }

    // --- Dynamic Session State ---
    let state = {
        pin: '',
        order: [],
        dashboard: {
            revenue: 0,
            orders: 0,
            upsellOrders: 0,
            upsellRevenue: 0,
            upsellCount: 0
        },
        competitors: { sw: 8, mk: 5 },
        currentCategory: 'smash-burgers',
        searchQuery: '',
        lastUpsellId: null,
        recentUpsells: [],
        dailyGoal: 18,
        chartData: [0],
        hasShownUpsellModal: false
    };

    // --- High-Quality Consistent Unsplash Food URLs ---
    const MENU = [
        { id: 'm1', name: 'Krabby Patty Supreme', category: 'smash-burgers', price: 5.99, image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=500&q=80', desc: 'Juicy double smash burger perfection.', popular: true },
        { id: 'm2', name: 'Jellyfish Burger', category: 'smash-burgers', price: 6.49, image: 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=500&q=80', desc: 'Colorful stacked burger with sweet sauce.', popular: false },
        { id: 'm3', name: 'Seaweed Chicken', category: 'smash-burgers', price: 4.99, image: 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=500&q=80', desc: 'Crispy chicken with fresh ocean herbs.', popular: false },
        { id: 'm4', name: 'Coral Hash Browns', category: 'breakfast', price: 2.99, image: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=500&q=80', desc: 'Crispy golden mornings.', popular: false },
        { id: 'm5', name: 'Sponge-Cakes', category: 'breakfast', price: 5.49, image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=500&q=80', desc: 'Fluffy pancake stack.', popular: true },
        { id: 's1', name: 'Kelp Fries', category: 'sides', price: 2.49, image: 'https://images.unsplash.com/photo-1598514982205-f36b96d1e8d4?auto=format&fit=crop&w=500&q=80', desc: 'Golden french fries with sea salt.', popular: true },
        { id: 's2', name: 'Sea-Shake', category: 'sides', price: 3.99, image: 'https://images.unsplash.com/photo-1572490122747-3968b75bb147?auto=format&fit=crop&w=500&q=80', desc: 'Creamy vanilla milkshake.', popular: true },
        { id: 's3', name: 'Barnacle Rings', category: 'sides', price: 3.49, image: 'https://images.unsplash.com/photo-1639024471283-03518883512d?auto=format&fit=crop&w=500&q=80', desc: 'Perfectly fried onion rings.', popular: false }
    ];

    const MODIFIERS = [
        { id: 'mod1', name: 'Add Cheese +$0.50', price: 0.50, default: true },
        { id: 'mod2', name: 'Make it Spicy', price: 0.00, default: false },
        { id: 'mod3', name: 'Extra Kelp Seasoning', price: 0.00, default: false },
        { id: 'mod4', name: 'Double Patty +$2.99', price: 2.99, default: false },
        { id: 'mod5', name: 'No Onions', price: 0.00, default: false }
    ];

    const COACH_TIPS = [
        "Try saying 'Would you like our famous crispy Kelp Fries to go with that Krabby Patty?'",
        "84% of customers who order the Jellyfish Burger also love the Sea-Shake!",
        "Remind them they can 'Make it Spicy' for free!",
        "Barnacle rings are perfect for sharing—suggest them to couples!"
    ];

    // --- Routing ---
    function navigateTo(screenId) {
        document.querySelectorAll('.app-screen').forEach(s => s.classList.remove('active'));
        document.getElementById(screenId).classList.add('active');
        
        const bNav = document.getElementById('bottom-nav');
        if (screenId === 'screen-login') {
            bNav.style.display = 'none';
        } else {
            bNav.style.display = 'flex';
            document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
            const activeNav = document.querySelector(`.nav-item[data-target="${screenId}"]`);
            if(activeNav) activeNav.classList.add('active');
        }
    }

    document.querySelectorAll('.nav-trigger').forEach(btn => {
        btn.addEventListener('click', () => {
            navigateTo(btn.dataset.target);
            if(btn.dataset.target === 'screen-pos') renderMenu();
            if(btn.dataset.target === 'screen-progress') updateDashboardUI();
        });
    });

    // --- Login Logic ---
    const dots = document.querySelectorAll('#login-pin-display .dot');
    document.querySelectorAll('#login-keypad .key:not(.invisible):not(.del)').forEach(btn => {
        btn.addEventListener('click', () => {
            if(state.pin.length < 4) {
                state.pin += btn.textContent;
                dots[state.pin.length - 1].classList.add('filled');
            }
        });
    });
    document.querySelector('#login-keypad .del').addEventListener('click', () => {
        if(state.pin.length > 0) {
            state.pin = state.pin.slice(0, -1);
            dots[state.pin.length].classList.remove('filled');
        }
    });
    document.getElementById('btn-clock-in').addEventListener('click', () => {
        if(state.pin.length === 4) {
            if(navigator.vibrate) navigator.vibrate(50);
            updateDashboardUI();
            updateTopUpsellersUI();
            setTimeout(() => navigateTo('screen-home'), 200);
        }
    });

    // --- POS Work UI Logic ---
    function renderPopular() {
        const popContainer = document.getElementById('popular-container');
        popContainer.innerHTML = '';
        MENU.filter(m => m.popular).forEach(m => {
            popContainer.innerHTML += `
                <div class="pop-card" onclick="openModifierModal('${m.id}')">
                    <div class="trending-badge">🔥 Trending</div>
                    <img src="${m.image}" alt="${m.name}">
                    <h4>${m.name}</h4>
                    <div class="pop-price">$${m.price.toFixed(2)}</div>
                    <button>+ Add</button>
                </div>
            `;
        });
    }

    function renderMenu() {
        const grid = document.getElementById('menu-grid');
        grid.innerHTML = '';
        const filtered = MENU.filter(m => {
            const matchesCat = m.category === state.currentCategory || m.category === 'sides';
            const matchesSearch = m.name.toLowerCase().includes(state.searchQuery.toLowerCase());
            return matchesCat && matchesSearch;
        });

        filtered.forEach(m => {
            grid.innerHTML += `
                <div class="menu-card" onclick="openModifierModal('${m.id}')">
                    <img src="${m.image}" alt="${m.name}">
                    <h4>${m.name}</h4>
                    <div class="menu-card-bottom">
                        <span class="price">$${m.price.toFixed(2)}</span>
                        <div class="add-btn">+</div>
                    </div>
                </div>
            `;
        });
    }

    document.querySelectorAll('.pos-tab').forEach(tab => {
        tab.addEventListener('click', (e) => {
            document.querySelectorAll('.pos-tab').forEach(t => t.classList.remove('active'));
            e.target.classList.add('active');
            state.currentCategory = e.target.dataset.cat;
            renderMenu();
        });
    });
    document.getElementById('menu-search').addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        renderMenu();
    });

    // --- Quick Sides & Coach FAB ---
    document.getElementById('fab-quick-sides').addEventListener('click', () => {
        const panel = document.getElementById('quick-sides-panel');
        const scroll = document.getElementById('qs-scroll');
        scroll.innerHTML = '';
        MENU.filter(m => m.category === 'sides').forEach(m => {
            scroll.innerHTML += `
                <div class="qs-card">
                    <img src="${m.image}">
                    <h5>${m.name}</h5>
                    <button onclick="quickAddSide('${m.id}')">+ $${m.price.toFixed(2)}</button>
                </div>
            `;
        });
        panel.classList.add('active');
    });
    document.getElementById('close-qs-btn').addEventListener('click', () => {
        document.getElementById('quick-sides-panel').classList.remove('active');
    });

    window.quickAddSide = (id) => {
        const item = MENU.find(m => m.id === id);
        state.order.push({
            id: Date.now().toString() + Math.random(), itemId: item.id, name: item.name, img: item.image,
            qty: 1, price: item.price, mods: ''
        });
        document.getElementById('quick-sides-panel').classList.remove('active');
        if (item.category === 'sides') {
            showUpsellToast();
        }
        renderCart();
    };

    document.getElementById('fab-coach').addEventListener('click', () => {
        const overlay = document.getElementById('coach-overlay');
        const tip = COACH_TIPS[Math.floor(Math.random() * COACH_TIPS.length)];
        document.getElementById('coach-text').textContent = tip;
        
        overlay.classList.add('active');
        setTimeout(() => overlay.classList.remove('active'), 8000);
    });

    function showUpsellToast() {
        const toast = document.getElementById('upsell-crab-toast');
        toast.classList.remove('hidden');
        setTimeout(() => toast.classList.add('hidden'), 2000);
    }

    // --- Modifiers Modal ---
    let currentModItem = null;
    let currentModQty = 1;
    let selectedMods = [];

    window.openModifierModal = (itemId) => {
        const item = MENU.find(m => m.id === itemId);
        if(!item) return;
        currentModItem = item; currentModQty = 1;
        selectedMods = item.category === 'smash-burgers' ? MODIFIERS.filter(m => m.default) : [];

        document.getElementById('mod-img').src = item.image;
        document.getElementById('mod-name').textContent = item.name;
        updateModPriceDisplay();
        
        const chipsContainer = document.getElementById('mod-chips');
        chipsContainer.innerHTML = '';
        
        if (item.category === 'smash-burgers') {
            MODIFIERS.forEach(mod => {
                const isSelected = selectedMods.some(m => m.id === mod.id);
                const chip = document.createElement('div');
                chip.className = `mod-chip ${isSelected ? 'selected' : ''}`;
                chip.textContent = mod.name;
                chip.onclick = () => {
                    if(chip.classList.contains('selected')) {
                        chip.classList.remove('selected');
                        selectedMods = selectedMods.filter(m => m.id !== mod.id);
                    } else {
                        chip.classList.add('selected');
                        selectedMods.push(mod);
                    }
                    updateModPriceDisplay();
                };
                chipsContainer.appendChild(chip);
            });
        } else {
            chipsContainer.innerHTML = '<p style="font-size:14px; color:#888; font-weight:600;">No modifiers available.</p>';
        }

        document.getElementById('mod-qty-val').textContent = currentModQty;
        document.getElementById('modifier-modal').classList.add('active');
    };

    function updateModPriceDisplay() {
        let price = currentModItem.price;
        selectedMods.forEach(m => price += m.price);
        document.getElementById('mod-price').textContent = `$${price.toFixed(2)}`;
    }

    document.getElementById('mod-qty-minus').onclick = () => { if(currentModQty > 1) { currentModQty--; document.getElementById('mod-qty-val').textContent = currentModQty; } };
    document.getElementById('mod-qty-plus').onclick = () => { currentModQty++; document.getElementById('mod-qty-val').textContent = currentModQty; };
    document.getElementById('close-modifier').onclick = () => document.getElementById('modifier-modal').classList.remove('active');
    
    document.getElementById('mod-add-btn').onclick = () => {
        let basePrice = currentModItem.price;
        selectedMods.forEach(m => basePrice += m.price);
        
        state.order.push({
            id: Date.now().toString() + Math.random(), itemId: currentModItem.id, name: currentModItem.name, img: currentModItem.image,
            qty: currentModQty, price: basePrice, mods: selectedMods.map(m => m.name).join(', ')
        });
        
        document.getElementById('modifier-modal').classList.remove('active');
        if (currentModItem.category === 'sides') {
            showUpsellToast();
        }
        renderCart();
    };

    // --- Inline Order Summary Panel ---
    function renderCart() {
        const list = document.getElementById('cart-items');
        const smartUpsell = document.getElementById('smart-upsell-container');
        const repeatBtn = document.getElementById('repeat-upsell-btn');
        const btnReview = document.getElementById('btn-review');
        
        if (state.order.length === 0) {
            list.innerHTML = '<div class="empty-cart-msg">Your order is empty. Select items from the menu to start.</div>';
            document.getElementById('cart-count').textContent = '0';
            document.getElementById('cart-subtotal').textContent = `$0.00`;
            document.getElementById('cart-tax').textContent = `$0.00`;
            document.getElementById('cart-total').textContent = `$0.00`;
            
            // Disable button
            btnReview.className = 'primary-btn review-btn disabled';
            btnReview.innerHTML = 'Add items to order';
            
            smartUpsell.classList.add('hidden');
            repeatBtn.classList.add('hidden');
            return;
        }
        
        list.innerHTML = '';
        let subtotal = 0;
        let count = 0;
        let hasMain = false;

        state.order.forEach(item => {
            subtotal += item.price * item.qty;
            count += item.qty;
            if(MENU.find(m=>m.id===item.itemId).category === 'smash-burgers') hasMain = true;
            
            list.innerHTML += `
                <div class="cart-item">
                    <img src="${item.img}">
                    <div class="cart-item-info">
                        <h5>${item.name}</h5>
                        <div class="mods">${item.mods}</div>
                    </div>
                    <div class="cart-item-controls">
                        <div class="qty-btn" onclick="updateCartQty('${item.id}', -1)">-</div>
                        <div class="item-qty-val">${item.qty}</div>
                        <div class="qty-btn" onclick="updateCartQty('${item.id}', 1)">+</div>
                    </div>
                    <div class="cart-item-price">$${(item.price * item.qty).toFixed(2)}</div>
                    <button class="cart-item-remove" onclick="removeCartItem('${item.id}')">✖</button>
                </div>
            `;
        });

        if (hasMain) {
            smartUpsell.classList.remove('hidden');
            let favHtml = '';
            if (state.lastUpsellId) {
                const fav = MENU.find(m=>m.id===state.lastUpsellId);
                favHtml = `
                    <div class="smart-card" style="border:2px solid #FF7A1F;">
                        <img src="${fav.image}">
                        <div class="smart-info">
                            <h6>⭐ ${fav.name}</h6>
                            <p>My Best Upsell</p>
                        </div>
                        <button onclick="quickAddSide('${fav.id}')">+ Add</button>
                    </div>
                `;
            }

            document.getElementById('smart-upsell-cards').innerHTML = favHtml + `
                <div class="smart-card">
                    <img src="${MENU.find(m=>m.id==='s1').image}">
                    <div class="smart-info">
                        <h6>Kelp Fries</h6>
                        <p>84% add this side</p>
                    </div>
                    <button onclick="quickAddSide('s1')">+ Add</button>
                </div>
                <div class="smart-card">
                    <img src="${MENU.find(m=>m.id==='s2').image}">
                    <div class="smart-info">
                        <h6>Sea-Shake</h6>
                        <p>Perfect pairing</p>
                    </div>
                    <button onclick="quickAddSide('s2')">+ Add</button>
                </div>
            `;
        } else {
            smartUpsell.classList.add('hidden');
        }

        if (state.lastUpsellId) {
            repeatBtn.classList.remove('hidden');
            repeatBtn.onclick = () => quickAddSide(state.lastUpsellId);
        } else {
            repeatBtn.classList.add('hidden');
        }

        const tax = subtotal * 0.08;
        const total = subtotal + tax;

        document.getElementById('cart-count').textContent = count;
        document.getElementById('cart-subtotal').textContent = `$${subtotal.toFixed(2)}`;
        document.getElementById('cart-tax').textContent = `$${tax.toFixed(2)}`;
        document.getElementById('cart-total').textContent = `$${total.toFixed(2)}`;
        
        // Setup Active Button Text & Pulse
        let hasUpsellSide = state.order.some(i => MENU.find(m => m.id === i.itemId).category === 'sides');
        if (btnReview.classList.contains('disabled')) {
            btnReview.classList.remove('disabled');
            btnReview.classList.add('active-pulse');
            setTimeout(() => btnReview.classList.remove('active-pulse'), 1600);
        }
        
        if (state.hasShownUpsellModal) {
            btnReview.innerHTML = 'Complete Order & Send to Kitchen<div style="font-size:12px; opacity:0.8; margin-top:4px;">' + count + ' items • $' + total.toFixed(2) + '</div>';
        } else if (hasUpsellSide) {
            btnReview.innerHTML = 'Review & Confirm (+Upsell) ✨<div style="font-size:12px; opacity:0.8; margin-top:4px;">' + count + ' items • $' + total.toFixed(2) + '</div>';
        } else {
            btnReview.innerHTML = 'Review & Confirm<div style="font-size:12px; opacity:0.8; margin-top:4px;">' + count + ' items • $' + total.toFixed(2) + '</div>';
        }
        
        // Auto-scroll to cart section so the user sees what was added
        const scrollArea = document.getElementById('pos-scroll-area');
        const cartSection = document.getElementById('cart-section');
        scrollArea.scrollTo({ top: cartSection.offsetTop - 20, behavior: 'smooth' });
    }

    window.updateCartQty = (id, delta) => {
        const item = state.order.find(i => i.id === id);
        if(item) {
            item.qty += delta;
            if(item.qty <= 0) removeCartItem(id);
            else renderCart();
        }
    };
    window.removeCartItem = (id) => {
        state.order = state.order.filter(i => i.id !== id);
        renderCart();
    };


    // --- AI Upsell Modal Flow ---
    let activeUpsellRevenue = 0;
    let activeUpsellName = "";

    document.getElementById('btn-review').onclick = () => {
        if (state.order.length === 0) return;

        const btn = document.getElementById('btn-review');
        const originalHtml = btn.innerHTML;
        
        if (navigator.vibrate) navigator.vibrate(40);
        
        // Show loading state
        btn.innerHTML = '<div class="spinner"></div> Sending...';
        btn.style.pointerEvents = 'none';

        setTimeout(() => {
            // Restore button logic after small delay for effect
            btn.innerHTML = originalHtml;
            btn.style.pointerEvents = 'auto';

            if (state.hasShownUpsellModal || state.order.some(i => MENU.find(m=>m.id===i.itemId).category === 'sides')) {
                openPayment();
                return;
            }

            const hasBurger = state.order.some(i => MENU.find(m=>m.id===i.itemId).category === 'smash-burgers');
            if (hasBurger && !state.hasShownUpsellModal) {
                const side = MENU.find(m=>m.id==='s1');
                document.getElementById('upsell-img').src = side.image;
                document.getElementById('upsell-title').textContent = `Add ${side.name}?`;
                document.getElementById('upsell-desc').textContent = side.desc;
                document.getElementById('upsell-price').textContent = `+$${side.price}`;
                
                document.getElementById('upsell-combo-title').textContent = `Krabby Patty + ${side.name}`;
                document.getElementById('upsell-combo-desc').textContent = `Main + Side - Save $1.00!`;
                document.getElementById('upsell-both-price').textContent = `+$${(side.price - 1.00).toFixed(2)}`;
                
                document.getElementById('upsell-modal').classList.add('active');
                state.hasShownUpsellModal = true;
                renderCart(); // refresh button text
            } else {
                openPayment();
            }
        }, 400);
    };

    const handleUpsellDecision = (addSingle, addCombo) => {
        document.getElementById('upsell-modal').classList.remove('active');
        state.hasShownUpsellModal = true;
        
        if (addSingle || addCombo) {
            const side = MENU.find(m => m.id === 's1');
            const price = addCombo ? side.price - 1.00 : side.price;
            state.order.push({
                id: Date.now().toString() + Math.random(), itemId: side.id, name: side.name, img: side.image,
                qty: 1, price: price, mods: addCombo ? 'Combo Discount' : ''
            });
            activeUpsellRevenue += price;
            activeUpsellName = addCombo ? `Combo (${side.name})` : side.name;
            state.lastUpsellId = side.id;
            
            showUpsellToast();
        }
        renderCart();
    };

    document.getElementById('btn-upsell-add').onclick = () => handleUpsellDecision(true, false);
    document.getElementById('btn-upsell-both').onclick = () => handleUpsellDecision(false, true);
    document.getElementById('btn-upsell-skip').onclick = () => handleUpsellDecision(false, false);

    // --- Payment Flow ---
    function openPayment() {
        document.getElementById('payment-modal').classList.add('active');
        document.getElementById('payment-total-display').textContent = document.getElementById('cart-total').textContent;
    }
    document.getElementById('close-payment').onclick = () => document.getElementById('payment-modal').classList.remove('active');

    document.querySelectorAll('.pay-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.getElementById('payment-modal').classList.remove('active');
            
            let sub = 0; state.order.forEach(i => sub += i.price * i.qty);
            const totalVal = sub * 1.08;

            setTimeout(() => {
                const overlay = document.getElementById('success-overlay');
                overlay.classList.add('active');
                document.getElementById('success-bell').classList.add('ringing');
                
                const upsellMsg = document.getElementById('success-upsell-msg');
                if (activeUpsellRevenue > 0) {
                    upsellMsg.textContent = `Upsell Master Move! +$${activeUpsellRevenue.toFixed(2)} revenue ✨`;
                    upsellMsg.classList.remove('hidden');
                } else {
                    upsellMsg.classList.add('hidden');
                }

                // Process Data
                state.dashboard.revenue += totalVal;
                state.dashboard.orders += 1;
                state.chartData.push(state.dashboard.revenue);
                
                if (activeUpsellRevenue > 0) {
                    state.dashboard.upsellOrders += 1;
                    state.dashboard.upsellRevenue += activeUpsellRevenue;
                    state.dashboard.upsellCount += 1;
                    
                    state.recentUpsells.unshift({ name: activeUpsellName, reason: "Customer loved the combo suggestion", time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) });
                    if(state.recentUpsells.length > 5) state.recentUpsells.pop();
                }

                if (state.dashboard.orders % 3 === 0) {
                    state.competitors.sw += 1;
                    if(Math.random() > 0.5) state.competitors.mk += 1;
                }

                setTimeout(() => {
                    overlay.classList.remove('active');
                    document.getElementById('success-bell').classList.remove('ringing');
                    
                    const mToast = document.getElementById('motivational-toast');
                    if (activeUpsellRevenue > 0) {
                        document.getElementById('mtoast-main').textContent = "+1 Upsell Added! Great job, SpongeBob 💪";
                        document.getElementById('mtoast-main').style.color = "var(--deep-teal)";
                        document.getElementById('mtoast-sub').textContent = `You added $${activeUpsellRevenue.toFixed(2)} in extra revenue this order`;
                        document.getElementById('mtoast-mascot').textContent = "🦀 \"Keep it up and we'll make record profits today!\"";
                        
                        if(state.dashboard.upsellCount === 5 || state.dashboard.upsellCount === 15 || state.dashboard.upsellCount === 30) {
                            setTimeout(() => {
                                document.getElementById('congrats-title').textContent = `🎉 ${state.dashboard.upsellCount} Upsells Today!`;
                                document.getElementById('congrats-modal').classList.add('active');
                                generateConfetti('congrats-confetti', 120);
                            }, 500);
                        }
                    } else {
                        document.getElementById('mtoast-main').textContent = "Order Completed";
                        document.getElementById('mtoast-main').style.color = "var(--coral-orange)";
                        document.getElementById('mtoast-sub').textContent = "No upsell this time.";
                        document.getElementById('mtoast-mascot').textContent = "🦀 \"Next time try the Smart Upsell Suggestions – they work 68% of the time!\"";
                    }
                    mToast.classList.add('active');
                    setTimeout(() => mToast.classList.remove('active'), 2500);
                    
                    if (state.dashboard.orders % 3 === 0) {
                        setTimeout(() => showGenericToast(`Team total upsells: ${state.dashboard.upsellCount + state.competitors.sw + state.competitors.mk} 🔥 You're leading the way!`), 3000);
                    }
                    
                    activeUpsellRevenue = 0;
                    activeUpsellName = "";
                    state.order = [];
                    state.hasShownUpsellModal = false;
                    renderCart();
                    updateTopUpsellersUI();
                    updateDashboardUI();
                    
                    // Reset scroll
                    document.getElementById('pos-scroll-area').scrollTo({top:0, behavior: 'smooth'});

                }, 2000);
            }, 200);
        });
    });

    document.getElementById('btn-congrats-close').onclick = () => {
        document.getElementById('congrats-modal').classList.remove('active');
    };

    // --- Dynamic Dashboards & Trackers ---
    function updateTopUpsellersUI() {
        const sb = state.dashboard.upsellCount;
        const sw = state.competitors.sw;
        const mk = state.competitors.mk;
        
        document.getElementById('home-sb-upsells').textContent = sb;
        document.getElementById('home-sw-upsells').textContent = sw;
        document.getElementById('home-mk-upsells').textContent = mk;
        
        document.getElementById('pos-sb-upsells').textContent = sb;
        document.getElementById('pos-sw-upsells').textContent = sw;
        document.getElementById('pos-mk-upsells').textContent = mk;

        const isFirst = sb >= sw && sb >= mk && sb > 0;
        const banner = document.getElementById('pos-sb-subtitle');
        if(isFirst) banner.classList.add('active');
        else banner.classList.remove('active');

        const av = document.getElementById('pos-av-sb');
        if(isFirst) { av.style.border = "2px solid #FFCC00"; av.style.boxShadow = "0 0 12px rgba(255, 204, 0, 0.4)"; }
        else { av.style.border = "1px solid var(--coral-orange)"; av.style.boxShadow = "none"; }
    }

    function updateDashboardUI() {
        document.getElementById('pos-streak-badge').textContent = `${state.dashboard.upsellCount}/5`;
        document.getElementById('dash-rev').textContent = `$${state.dashboard.revenue.toFixed(2)}`;
        document.getElementById('dash-orders').textContent = state.dashboard.orders;
        
        const avgLift = state.dashboard.orders > 0 ? (state.dashboard.upsellRevenue / state.dashboard.orders) : 0;
        document.getElementById('dash-lift').textContent = `+$${avgLift.toFixed(2)}`;

        const convRate = state.dashboard.orders > 0 ? Math.floor((state.dashboard.upsellOrders / state.dashboard.orders) * 100) : 0;
        document.getElementById('dash-ring-text').textContent = `${convRate}%`;
        document.getElementById('pos-mini-ring-val').textContent = `${convRate}%`;
        
        const mainOffset = 251 - (251 * (convRate / 100));
        document.getElementById('dash-ring').style.strokeDashoffset = mainOffset;
        const miniOffset = 100 - convRate;
        document.getElementById('pos-mini-ring').style.strokeDashoffset = miniOffset;

        const goalPct = Math.min(100, (state.dashboard.upsellCount / state.dailyGoal) * 100);
        document.getElementById('home-goal-text').textContent = `${state.dashboard.upsellCount}/${state.dailyGoal}`;
        document.getElementById('prog-goal-text').textContent = `${state.dashboard.upsellCount}/${state.dailyGoal}`;
        
        const hFill = document.getElementById('home-goal-fill');
        const pFill = document.getElementById('prog-goal-fill');
        hFill.style.width = `${goalPct}%`;
        pFill.style.width = `${goalPct}%`;

        if (state.dashboard.upsellCount >= state.dailyGoal) {
            hFill.classList.add('complete'); pFill.classList.add('complete');
            document.getElementById('home-goal-mascot').classList.add('active');
        }

        const recentList = document.getElementById('recent-upsells-list');
        if (state.recentUpsells.length > 0) {
            recentList.innerHTML = '';
            state.recentUpsells.forEach(u => {
                recentList.innerHTML += `
                    <div class="recent-item">
                        <div class="recent-item-top"><span>${u.name}</span><span>${u.time}</span></div>
                        <div class="recent-item-bot">💡 ${u.reason}</div>
                    </div>
                `;
            });
        }

        if(state.dashboard.upsellCount >= 5) document.getElementById('badge-bronze').classList.add('unlocked');
        if(state.dashboard.upsellCount >= 15) document.getElementById('badge-silver').classList.add('unlocked');
        if(state.dashboard.upsellCount >= 30) document.getElementById('badge-gold').classList.add('unlocked');

        updateLineChart();
        
        const bar = document.getElementById('dash-bar-active');
        const maxOrdersExpected = 20;
        const barHeightPct = Math.min(1, state.dashboard.orders / maxOrdersExpected);
        bar.style.transform = `scaleY(${barHeightPct})`;
    }

    function updateLineChart() {
        const maxRev = Math.max(...state.chartData, 50);
        const pts = state.chartData.map((val, i) => {
            const x = 10 + (i * (280 / Math.max(state.chartData.length - 1, 1)));
            const y = 90 - ((val / maxRev) * 70);
            return `${x},${y}`;
        });
        
        let pathD = `M ${pts[0].replace(',', ' ')}`;
        for(let i=1; i<pts.length; i++) {
            pathD += ` L ${pts[i].replace(',', ' ')}`;
        }
        document.getElementById('chart-line').setAttribute('d', pathD);
        
        const g = document.getElementById('chart-points');
        g.innerHTML = '';
        pts.forEach(p => {
            const [x,y] = p.split(',');
            g.innerHTML += `<circle cx="${x}" cy="${y}" r="5" fill="#1C2A44" stroke="#FFF" stroke-width="2" />`;
        });
    }

    function showGenericToast(msg) {
        const tContainer = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.textContent = msg;
        tContainer.appendChild(toast);
        setTimeout(() => toast.remove(), 3000);
    }

    function generateConfetti(rootId, amount) {
        const root = document.getElementById(rootId);
        root.innerHTML = '';
        const colors = ['#FF7A1F', '#FFCC00', '#00C4B4', '#FF4D4D', '#FFF'];
        for(let i = 0; i < amount; i++) {
            const c = document.createElement('div');
            c.style.position = 'absolute';
            c.style.width = '16px'; c.style.height = '16px';
            c.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            c.style.left = Math.random() * 100 + '%';
            c.style.top = '-20px';
            c.style.borderRadius = Math.random() > 0.5 ? '50%' : '4px';
            c.style.animation = `confettiFall ${Math.random() * 2 + 2}s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards`;
            c.style.animationDelay = Math.random() * 1 + 's';
            root.appendChild(c);
        }
    }

    // Initial setup
    renderPopular();
    renderMenu();
    updateDashboardUI();
    updateTopUpsellersUI();
});
