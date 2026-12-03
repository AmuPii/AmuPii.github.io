document.addEventListener('DOMContentLoaded', () => {
    // --- FUNDO HÍBRIDO 3 EM 1: CÉU PARALLAX + MALHA COM BRILHO + CONEXÕES NO CURSOR ---
    const canvas = document.getElementById('hybrid-bg-canvas');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        let width = 0;
        let height = 0;

        const gridSpacing = 36;
        const spotlightRadius = 220;
        const gridConnectRadius = 135;
        const nodeConnectRadius = 130;
        const mouseNodeRadius = 185;

        let deepStars = [];
        let floatNodes = [];
        let shootingStar = null;
        let nextShootingStarAt = performance.now() + 3500;

        const pointer = {
            rawX: null,
            rawY: null,
            x: 0,
            y: 0,
            normX: 0,
            normY: 0,
            smoothNormX: 0,
            smoothNormY: 0,
            active: false,
            intensity: 0
        };

        function wrap(val, max) {
            return ((val % max) + max) % max;
        }

        function initScene() {
            const dpr = window.devicePixelRatio || 1;
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            if (!pointer.active) {
                pointer.x = width * 0.5;
                pointer.y = height * 0.4;
            }

            // Camada 1 (Fundo distante): Estrelas com profundidade e brilho
            const starCount = Math.min(130, Math.max(60, Math.floor((width * height) / 14000)));
            deepStars = [];
            for (let i = 0; i < starCount; i++) {
                const depth = Math.random() < 0.65 ? 0.35 : 0.65;
                deepStars.push({
                    x: Math.random() * width,
                    y: Math.random() * height,
                    driftY: -(Math.random() * 0.06 + 0.015) * depth,
                    depth,
                    size: depth < 0.5 ? Math.random() * 0.6 + 0.5 : Math.random() * 0.8 + 0.9,
                    isCyan: Math.random() < 0.25,
                    phase: Math.random() * Math.PI * 2,
                    twinkleSpeed: Math.random() * 0.03 + 0.01
                });
            }

            // Camada 3 (Primeiro plano próximo): Partículas flutuantes com parallax forte e conexões
            const nodeCount = Math.min(55, Math.max(24, Math.floor((width * height) / 32000)));
            floatNodes = [];
            for (let i = 0; i < nodeCount; i++) {
                floatNodes.push({
                    x: Math.random() * width,
                    y: Math.random() * height,
                    vx: (Math.random() - 0.5) * 0.45,
                    vy: (Math.random() - 0.5) * 0.45,
                    depth: Math.random() * 0.6 + 1.6, // mais perto da câmera
                    size: Math.random() * 1.3 + 1.4,
                    isCyan: Math.random() < 0.55,
                    phase: Math.random() * Math.PI * 2,
                    twinkleSpeed: Math.random() * 0.025 + 0.01
                });
            }
        }

        window.addEventListener('mousemove', (e) => {
            if (!pointer.active) {
                pointer.x = e.clientX;
                pointer.y = e.clientY;
            }
            pointer.rawX = e.clientX;
            pointer.rawY = e.clientY;
            pointer.normX = (e.clientX / Math.max(1, width) - 0.5) * 2;
            pointer.normY = (e.clientY / Math.max(1, height) - 0.5) * 2;
            pointer.active = true;
        });

        window.addEventListener('mouseleave', () => {
            pointer.active = false;
            pointer.normX = 0;
            pointer.normY = 0;
        });

        window.addEventListener('resize', initScene);
        initScene();

        function spawnShootingStar() {
            shootingStar = {
                x: Math.random() * width * 0.7 + width * 0.1,
                y: Math.random() * height * 0.35,
                vx: Math.random() * 6 + 7,
                vy: Math.random() * 3 + 3.2,
                len: Math.random() * 65 + 55,
                life: 0,
                maxLife: 44
            };
        }

        function animateHybridBg(now) {
            ctx.clearRect(0, 0, width, height);
            const isLight = document.body.classList.contains('light-mode');
            const baseR = isLight ? 30 : 255;
            const baseG = isLight ? 41 : 255;
            const baseB = isLight ? 59 : 255;
            const accR = 0;
            const accG = isLight ? 102 : 188;
            const accB = isLight ? 204 : 212;
            const baseRgb = `${baseR}, ${baseG}, ${baseB}`;
            const accentRgb = `${accR}, ${accG}, ${accB}`;

            // Suavização do cursor e do parallax 3D
            if (pointer.active && pointer.rawX !== null) {
                pointer.x += (pointer.rawX - pointer.x) * 0.18;
                pointer.y += (pointer.rawY - pointer.y) * 0.18;
                pointer.intensity += (1 - pointer.intensity) * 0.09;
            } else {
                pointer.intensity += (0 - pointer.intensity) * 0.05;
            }
            pointer.smoothNormX += (pointer.normX - pointer.smoothNormX) * 0.06;
            pointer.smoothNormY += (pointer.normY - pointer.smoothNormY) * 0.06;

            const scrollY = window.scrollY || window.pageYOffset || 0;

            // --- 1. CAMADA FUNDA: ESTRELAS DISTANTES COM PARALLAX + ESTRELA CADENTE ---
            for (let i = 0; i < deepStars.length; i++) {
                const s = deepStars[i];
                s.y = wrap(s.y + s.driftY, height);
                s.phase += s.twinkleSpeed;

                const sx = wrap(s.x - pointer.smoothNormX * (14 * s.depth), width);
                const sy = wrap(s.y - pointer.smoothNormY * (14 * s.depth) - scrollY * (0.06 * s.depth), height);
                const twinkle = (0.2 + 0.65 * (0.5 + 0.5 * Math.sin(s.phase))) * (isLight ? 0.55 : 0.85);
                const rgb = s.isCyan ? accentRgb : baseRgb;

                ctx.beginPath();
                ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(${rgb}, ${twinkle.toFixed(3)})`;
                ctx.fill();
            }

            if (!shootingStar && now >= nextShootingStarAt) {
                spawnShootingStar();
            }
            if (shootingStar) {
                shootingStar.x += shootingStar.vx;
                shootingStar.y += shootingStar.vy;
                shootingStar.life++;
                const progress = shootingStar.life / shootingStar.maxLife;
                const alpha = Math.sin(progress * Math.PI) * (isLight ? 0.45 : 0.75);
                const tailX = shootingStar.x - shootingStar.vx * (shootingStar.len / 10);
                const tailY = shootingStar.y - shootingStar.vy * (shootingStar.len / 10);
                const sGrad = ctx.createLinearGradient(shootingStar.x, shootingStar.y, tailX, tailY);
                sGrad.addColorStop(0, `rgba(${accentRgb}, ${alpha.toFixed(3)})`);
                sGrad.addColorStop(1, `rgba(${accentRgb}, 0)`);
                ctx.beginPath();
                ctx.strokeStyle = sGrad;
                ctx.lineWidth = 1.4;
                ctx.moveTo(shootingStar.x, shootingStar.y);
                ctx.lineTo(tailX, tailY);
                ctx.stroke();

                if (shootingStar.life >= shootingStar.maxLife || shootingStar.x > width + 100 || shootingStar.y > height + 100) {
                    shootingStar = null;
                    nextShootingStarAt = now + 5000 + Math.random() * 5000;
                }
            }

            // --- 2. CAMADA INTERMEDIÁRIA: MALHA PONTILHADA EM PERSPECTIVA + BRILHO E CONEXÕES AO MOUSE ---
            if (pointer.intensity > 0.01) {
                const glowAlpha = (isLight ? 0.09 : 0.13) * pointer.intensity;
                const grad = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, spotlightRadius * 1.3);
                grad.addColorStop(0, `rgba(${accentRgb}, ${glowAlpha.toFixed(3)})`);
                grad.addColorStop(0.55, `rgba(${accentRgb}, ${(glowAlpha * 0.35).toFixed(3)})`);
                grad.addColorStop(1, `rgba(${accentRgb}, 0)`);
                ctx.fillStyle = grad;
                ctx.fillRect(0, 0, width, height);
            }

            const gridShiftX = wrap(-pointer.smoothNormX * 22, gridSpacing);
            const gridShiftY = wrap(-pointer.smoothNormY * 22 - scrollY * 0.16, gridSpacing);
            const time = now * 0.0016;
            const cols = Math.ceil(width / gridSpacing) + 2;
            const rows = Math.ceil(height / gridSpacing) + 2;
            const centerX = width * 0.5;
            const centerY = height * 0.5;
            const maxCenterDist = Math.hypot(centerX, centerY) || 1;

            for (let r = -1; r < rows; r++) {
                const baseY = r * gridSpacing + gridShiftY;
                for (let c = -1; c < cols; c++) {
                    const baseX = c * gridSpacing + gridShiftX;

                    // Sensação de profundidade/distância no centro da tela (efeito túnel/horizonte sutil)
                    const dcx = baseX - centerX;
                    const dcy = baseY - centerY;
                    const centerRatio = Math.hypot(dcx, dcy) / maxCenterDist; // 0 no centro (fundo), 1 nas bordas (perto)
                    const perspectiveScale = 0.65 + centerRatio * 0.65;

                    const wave = 0.5 + 0.5 * Math.sin(time + c * 0.25 + r * 0.2);
                    let alpha = ((isLight ? 0.09 : 0.10) + wave * 0.06) * (0.7 + centerRatio * 0.45);
                    let radius = 0.95 * perspectiveScale;
                    let drawX = baseX;
                    let drawY = baseY;
                    let mix = 0;

                    if (pointer.intensity > 0.01 && pointer.rawX !== null) {
                        const dx = baseX - pointer.rawX;
                        const dy = baseY - pointer.rawY;
                        if (Math.abs(dx) < spotlightRadius && Math.abs(dy) < spotlightRadius) {
                            const dist = Math.hypot(dx, dy);
                            if (dist < spotlightRadius) {
                                const falloff = Math.pow(1 - dist / spotlightRadius, 1.6) * pointer.intensity;
                                mix = falloff;
                                alpha = Math.min(0.95, alpha + falloff * 0.75);
                                radius += falloff * 1.35;

                                // Leve curvatura 3D de profundidade perto do mouse
                                if (dist > 1) {
                                    drawX -= (dx / dist) * falloff * 5;
                                    drawY -= (dy / dist) * falloff * 5;
                                }

                                // Risquinhos conectando os pontos iluminados da malha ao cursor (Opção 1 + Opção 3)
                                if (dist < gridConnectRadius) {
                                    const lineAlpha = Math.pow(1 - dist / gridConnectRadius, 1.5) * 0.42 * pointer.intensity;
                                    ctx.beginPath();
                                    ctx.strokeStyle = `rgba(${accentRgb}, ${lineAlpha.toFixed(3)})`;
                                    ctx.lineWidth = 0.75;
                                    ctx.moveTo(drawX, drawY);
                                    ctx.lineTo(pointer.rawX, pointer.rawY);
                                    ctx.stroke();
                                }
                            }
                        }
                    }

                    const cr = Math.round(baseR + (accR - baseR) * mix);
                    const cg = Math.round(baseG + (accG - baseG) * mix);
                    const cb = Math.round(baseB + (accB - baseB) * mix);

                    ctx.beginPath();
                    ctx.arc(drawX, drawY, radius, 0, Math.PI * 2);
                    ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${alpha.toFixed(3)})`;
                    ctx.fill();
                }
            }

            // --- 3. CAMADA FRONTAL: PARTÍCULAS PRÓXIMAS COM PARALLAX FORTE E CONSTELAÇÃO ---
            const renderedNodes = [];
            for (let i = 0; i < floatNodes.length; i++) {
                const n = floatNodes[i];
                n.x = wrap(n.x + n.vx, width);
                n.y = wrap(n.y + n.vy, height);
                n.phase += n.twinkleSpeed;

                const nx = wrap(n.x - pointer.smoothNormX * (26 * n.depth), width);
                const ny = wrap(n.y - pointer.smoothNormY * (26 * n.depth) - scrollY * (0.18 * n.depth), height);
                renderedNodes.push({ x: nx, y: ny, size: n.size, isCyan: n.isCyan, phase: n.phase });
            }

            for (let i = 0; i < renderedNodes.length; i++) {
                const p = renderedNodes[i];

                // Conexão das partículas frontais com o mouse
                if (pointer.intensity > 0.01 && pointer.rawX !== null) {
                    const distM = Math.hypot(pointer.rawX - p.x, pointer.rawY - p.y);
                    if (distM < mouseNodeRadius) {
                        const mAlpha = (1 - distM / mouseNodeRadius) * 0.6 * pointer.intensity;
                        ctx.beginPath();
                        ctx.strokeStyle = `rgba(${accentRgb}, ${mAlpha.toFixed(3)})`;
                        ctx.lineWidth = 1.0;
                        ctx.moveTo(p.x, p.y);
                        ctx.lineTo(pointer.rawX, pointer.rawY);
                        ctx.stroke();
                    }
                }

                // Conexão sutil entre partículas frontais próximas
                for (let j = i + 1; j < renderedNodes.length; j++) {
                    const p2 = renderedNodes[j];
                    const dx = p.x - p2.x;
                    const dy = p.y - p2.y;
                    if (Math.abs(dx) > nodeConnectRadius || Math.abs(dy) > nodeConnectRadius) continue;
                    const dist = Math.hypot(dx, dy);
                    if (dist < nodeConnectRadius) {
                        const lAlpha = (1 - dist / nodeConnectRadius) * (isLight ? 0.18 : 0.24);
                        ctx.beginPath();
                        ctx.strokeStyle = `rgba(${accentRgb}, ${lAlpha.toFixed(3)})`;
                        ctx.lineWidth = 0.7;
                        ctx.moveTo(p.x, p.y);
                        ctx.lineTo(p2.x, p2.y);
                        ctx.stroke();
                    }
                }

                const twinkle = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(p.phase));
                const rgb = p.isCyan ? accentRgb : baseRgb;

                // Halo suave nas partículas em primeiro plano para reforçar profundidade
                const glowGrad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 3.4);
                glowGrad.addColorStop(0, `rgba(${rgb}, ${(twinkle * 0.32).toFixed(3)})`);
                glowGrad.addColorStop(1, `rgba(${rgb}, 0)`);
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size * 3.4, 0, Math.PI * 2);
                ctx.fillStyle = glowGrad;
                ctx.fill();

                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(${rgb}, ${twinkle.toFixed(3)})`;
                ctx.fill();
            }

            requestAnimationFrame(animateHybridBg);
        }

        requestAnimationFrame(animateHybridBg);
    }

    // --- SLIDER DE PROJETOS (DRAG + BOTÕES + FILTROS) ---
    const slider = document.querySelector('.slider');
    const prevBtn = document.getElementById('slider-prev');
    const nextBtn = document.getElementById('slider-next');
    let isDown = false;
    let startX;
    let scrollLeft;

    if (slider) {
        slider.addEventListener('mousedown', (e) => {
            isDown = true;
            slider.classList.add('active');
            startX = e.pageX - slider.offsetLeft;
            scrollLeft = slider.scrollLeft;
        });

        slider.addEventListener('mouseleave', () => {
            isDown = false;
            slider.classList.remove('active');
        });

        slider.addEventListener('mouseup', () => {
            isDown = false;
            slider.classList.remove('active');
        });

        slider.addEventListener('mousemove', (e) => {
            if (!isDown) return;
            e.preventDefault();
            const x = e.pageX - slider.offsetLeft;
            const walk = (x - startX) * 1.8;
            slider.scrollLeft = scrollLeft - walk;
        });

        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                slider.scrollBy({ left: -330, behavior: 'smooth' });
            });
        }
        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                slider.scrollBy({ left: 330, behavior: 'smooth' });
            });
        }
    }

    // --- FILTRO INTERATIVO DE PROJETOS ---
    const projectFilterBtns = document.querySelectorAll('[data-filter]');
    const projectCards = document.querySelectorAll('.project-card');

    projectFilterBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
            const filter = btn.getAttribute('data-filter');
            projectFilterBtns.forEach((b) => {
                b.classList.toggle('active', b === btn);
                b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
            });

            projectCards.forEach((card) => {
                const cats = (card.getAttribute('data-category') || '').split(/\s+/);
                const show = filter === 'all' || cats.includes(filter);
                card.hidden = !show;
            });

            if (slider) slider.scrollTo({ left: 0, behavior: 'smooth' });
        });
    });

    // --- FILTRO INTERATIVO DE FERRAMENTAS (STACK) ---
    const toolFilterBtns = document.querySelectorAll('[data-tool-filter]');
    const toolCards = document.querySelectorAll('.tool-card');

    toolFilterBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
            const filter = btn.getAttribute('data-tool-filter');
            toolFilterBtns.forEach((b) => {
                b.classList.toggle('active', b === btn);
                b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
            });

            toolCards.forEach((card) => {
                const cat = card.getAttribute('data-tool-cat');
                card.hidden = !(filter === 'all' || cat === filter);
            });
        });
    });

    // --- DESTAQUE DO LINK ATIVO NA NAVEGAÇÃO ---
    const navAnchors = document.querySelectorAll('.nav-links a[href^="#"]');
    const observedSections = Array.from(navAnchors)
        .map((a) => document.querySelector(a.getAttribute('href')))
        .filter(Boolean);

    if ('IntersectionObserver' in window && observedSections.length > 0) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    const id = `#${entry.target.id}`;
                    navAnchors.forEach((a) => {
                        a.classList.toggle('active', a.getAttribute('href') === id);
                    });
                }
            });
        }, { rootMargin: '-30% 0px -55% 0px' });

        observedSections.forEach((sec) => observer.observe(sec));
    }

    // --- THEME TOGGLE (dark / light) ---
    const themeToggle = document.getElementById('theme-toggle');
    const themeIcon = themeToggle ? themeToggle.querySelector('i') : null;

    function applyTheme(theme) {
        if (theme === 'light') {
            document.body.classList.add('light-mode');
            if (themeIcon) { themeIcon.classList.remove('fa-moon'); themeIcon.classList.add('fa-sun'); }
            if (themeToggle) { themeToggle.setAttribute('aria-pressed', 'true'); themeToggle.title = 'Ativar modo escuro'; }
        } else {
            document.body.classList.remove('light-mode');
            if (themeIcon) { themeIcon.classList.remove('fa-sun'); themeIcon.classList.add('fa-moon'); }
            if (themeToggle) { themeToggle.setAttribute('aria-pressed', 'false'); themeToggle.title = 'Ativar modo claro'; }
        }
    }

    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
        applyTheme(savedTheme);
    } else {
        const prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
        applyTheme(prefersLight ? 'light' : 'dark');
    }

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const isLight = document.body.classList.toggle('light-mode');
            const newTheme = isLight ? 'light' : 'dark';
            applyTheme(newTheme);
            localStorage.setItem('theme', newTheme);
        });
    }

});