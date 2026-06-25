/**
 * ============================================
 * TASNIM SOLUTION - MAIN.JS
 * Animations professionnelles & interactions
 * ============================================
 */

(function() {
  'use strict';

  // ============================================
  // 1. CONFIGURATION
  // ============================================
  const CONFIG = {
    SCROLL_THRESHOLD: 0.15,    // Seuil d'apparition des éléments (15% visible)
    SCROLL_OFFSET: 80,         // Offset pour les ancres de navigation
    DEBOUNCE_DELAY: 100,       // Délai de debounce pour le scroll
    TYPING_SPEED: 60,          // Vitesse de frappe (ms par caractère)
    TYPING_PAUSE: 2000,        // Pause avant de recommencer
    PARALLAX_SPEED: 0.4,       // Vitesse de l'effet parallax
  };

  // ============================================
  // 2. UTILITAIRES
  // ============================================
  const Utils = {
    // Debounce : limite les appels fréquents
    debounce(fn, delay = CONFIG.DEBOUNCE_DELAY) {
      let timer;
      return function(...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), delay);
      };
    },

    // Throttle : limite le taux d'exécution
    throttle(fn, limit = 100) {
      let inThrottle = false;
      return function(...args) {
        if (!inThrottle) {
          fn.apply(this, args);
          inThrottle = true;
          setTimeout(() => inThrottle = false, limit);
        }
      };
    },

    // Vérifie si un élément est visible dans le viewport
    isElementInViewport(el, threshold = CONFIG.SCROLL_THRESHOLD) {
      const rect = el.getBoundingClientRect();
      const windowHeight = window.innerHeight || document.documentElement.clientHeight;
      const visibleHeight = Math.min(rect.bottom, windowHeight) - Math.max(rect.top, 0);
      return visibleHeight > rect.height * threshold;
    },

    // Vérifie si un élément est partiellement visible
    isElementPartiallyVisible(el) {
      const rect = el.getBoundingClientRect();
      const windowHeight = window.innerHeight || document.documentElement.clientHeight;
      return rect.top < windowHeight && rect.bottom > 0;
    },

    // Génère un nombre aléatoire entre min et max
    random(min, max) {
      return Math.random() * (max - min) + min;
    },

    // Sélectionne les éléments avec un sélecteur
    qs(selector, context = document) {
      return context.querySelector(selector);
    },

    qsa(selector, context = document) {
      return context.querySelectorAll(selector);
    }
  };

  // ============================================
  // 3. OBSERVATEUR D'INTERSECTION (moderne)
  // ============================================
  class IntersectionObserverManager {
    constructor() {
      this.observer = null;
      this.observedElements = new Map();
      this.init();
    }

    init() {
      if (!('IntersectionObserver' in window)) {
        this.fallbackObserver();
        return;
      }

      this.observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          const target = entry.target;
          const callback = this.observedElements.get(target);
          
          if (entry.isIntersecting && callback) {
            callback(target);
            // On peut garder l'élément observé ou le retirer
            // this.observer.unobserve(target);
            // this.observedElements.delete(target);
          }
        });
      }, {
        threshold: CONFIG.SCROLL_THRESHOLD,
        rootMargin: '0px 0px -50px 0px'
      });
    }

    observe(element, callback) {
      if (!element) return;
      
      // Si l'élément est déjà visible, exécuter immédiatement
      if (Utils.isElementInViewport(element, CONFIG.SCROLL_THRESHOLD)) {
        callback(element);
        return;
      }

      if (this.observer) {
        this.observedElements.set(element, callback);
        this.observer.observe(element);
      } else {
        // Fallback
        this.fallbackObserve(element, callback);
      }
    }

    // Fallback pour les navigateurs anciens
    fallbackObserver() {
      this.observer = null;
      this.fallbackCheck = Utils.throttle(() => {
        this.observedElements.forEach((callback, element) => {
          if (Utils.isElementInViewport(element, CONFIG.SCROLL_THRESHOLD)) {
            callback(element);
            this.observedElements.delete(element);
          }
        });
      }, 200);
      
      window.addEventListener('scroll', this.fallbackCheck);
      window.addEventListener('resize', this.fallbackCheck);
    }

    fallbackObserve(element, callback) {
      this.observedElements.set(element, callback);
      if (Utils.isElementInViewport(element, CONFIG.SCROLL_THRESHOLD)) {
        callback(element);
        this.observedElements.delete(element);
      }
    }

    disconnect() {
      if (this.observer) {
        this.observer.disconnect();
      }
      if (this.fallbackCheck) {
        window.removeEventListener('scroll', this.fallbackCheck);
        window.removeEventListener('resize', this.fallbackCheck);
      }
      this.observedElements.clear();
    }
  }

  // ============================================
  // 4. ANIMATIONS AU SCROLL
  // ============================================
  class ScrollAnimator {
    constructor() {
      this.observer = new IntersectionObserverManager();
      this.animatedElements = [];
      this.init();
    }

    init() {
      // Éléments à animer au scroll
      const selectors = [
        '.card',
        '.stat-box',
        '.hero-card',
        '.location-card',
        '.map-card',
        '.cta',
        '.section-head',
        '.contacts-grid .card'
      ];

      selectors.forEach(selector => {
        const elements = Utils.qsa(selector);
        elements.forEach(el => {
          // Ajouter une classe pour l'état initial
          el.classList.add('animate-on-scroll');
          this.animatedElements.push(el);
          
          this.observer.observe(el, (element) => {
            this.animateElement(element);
          });
        });
      });

      // Animation des liens de navigation
      this.initNavAnimation();
    }

    animateElement(element) {
      // Ajouter la classe d'animation
      element.classList.add('animated');
      
      // Pour les cartes, ajouter un délai basé sur l'index
      const parent = element.parentElement;
      if (parent) {
        const siblings = Array.from(parent.children);
        const index = siblings.indexOf(element);
        if (index > -1 && index < 10) {
          element.style.animationDelay = `${index * 0.08}s`;
        }
      }

      // Animation spécifique pour les stats (compteur)
      if (element.classList.contains('stat-box')) {
        this.animateCounter(element);
      }
    }

    animateCounter(element) {
      const strong = element.querySelector('strong');
      if (!strong) return;
      
      const text = strong.textContent;
      // Détecter si c'est un pourcentage ou un nombre
      const isPercentage = text.includes('%');
      const isText = isNaN(parseFloat(text));
      
      if (isText) return;
      
      const targetValue = parseFloat(text);
      const isFloat = targetValue % 1 !== 0;
      const duration = 1500;
      const startTime = performance.now();
      
      strong.textContent = '0';
      
      const updateCounter = (currentTime) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // Easing ease-out
        const eased = 1 - Math.pow(1 - progress, 3);
        const currentValue = eased * targetValue;
        
        if (isFloat) {
          strong.textContent = currentValue.toFixed(1) + (isPercentage ? '%' : '');
        } else {
          strong.textContent = Math.floor(currentValue) + (isPercentage ? '%' : '');
        }
        
        if (progress < 1) {
          requestAnimationFrame(updateCounter);
        } else {
          strong.textContent = text;
        }
      };
      
      requestAnimationFrame(updateCounter);
    }

    initNavAnimation() {
      const links = Utils.qsa('.nav-links a');
      links.forEach(link => {
        link.addEventListener('click', (e) => {
          const targetId = link.getAttribute('href');
          if (targetId && targetId.startsWith('#')) {
            e.preventDefault();
            const target = document.querySelector(targetId);
            if (target) {
              const offset = CONFIG.SCROLL_OFFSET;
              const targetPosition = target.getBoundingClientRect().top + window.pageYOffset - offset;
              window.scrollTo({
                top: targetPosition,
                behavior: 'smooth'
              });
              
              // Fermer le menu mobile
              const navLinks = document.getElementById('navLinks');
              const menuToggle = document.getElementById('menuToggle');
              if (navLinks && navLinks.classList.contains('open')) {
                navLinks.classList.remove('open');
                if (menuToggle) {
                  menuToggle.setAttribute('aria-expanded', 'false');
                }
              }
            }
          }
        });
      });
    }

    // Rafraîchir les animations (utile après un chargement dynamique)
    refresh() {
      this.animatedElements.forEach(el => {
        if (Utils.isElementInViewport(el, CONFIG.SCROLL_THRESHOLD)) {
          this.animateElement(el);
        }
      });
    }

    destroy() {
      this.observer.disconnect();
    }
  }

  // ============================================
  // 5. TEXTE À TAPER (Typing Effect)
  // ============================================
  class TypingEffect {
    constructor() {
      this.elements = [];
      this.init();
    }

    init() {
      // Chercher les éléments avec la classe .typing-effect
      const elements = Utils.qsa('.typing-effect, .hero-grid h1 span');
      elements.forEach(el => {
        // Sauvegarder le texte original
        const originalText = el.textContent.trim();
        if (originalText) {
          this.elements.push({
            element: el,
            text: originalText,
            isTyping: false
          });
        }
      });

      // Démarrer le premier effet
      if (this.elements.length > 0) {
        this.startTyping(0);
      }
    }

    startTyping(index) {
      if (index >= this.elements.length) return;
      
      const item = this.elements[index];
      if (item.isTyping) return;
      
      item.isTyping = true;
      const el = item.element;
      const text = item.text;
      let currentIndex = 0;
      let isDeleting = false;
      
      // Nettoyer l'élément
      el.textContent = '';
      
      const type = () => {
        if (!isDeleting) {
          // Ajouter un caractère
          el.textContent = text.substring(0, currentIndex + 1);
          currentIndex++;
          
          if (currentIndex <= text.length) {
            // Pause à la fin du mot
            if (currentIndex === text.length) {
              setTimeout(() => {
                isDeleting = true;
                setTimeout(type, CONFIG.TYPING_PAUSE);
              }, 300);
            } else {
              setTimeout(type, CONFIG.TYPING_SPEED);
            }
          }
        } else {
          // Supprimer un caractère
          el.textContent = text.substring(0, currentIndex - 1);
          currentIndex--;
          
          if (currentIndex > 0) {
            setTimeout(type, CONFIG.TYPING_SPEED / 2);
          } else {
            // Passer à l'élément suivant
            item.isTyping = false;
            const nextIndex = (index + 1) % this.elements.length;
            setTimeout(() => this.startTyping(nextIndex), 300);
          }
        }
      };
      
      // Démarrer
      setTimeout(type, 300);
    }
  }

  // ============================================
  // 6. EFFET PARALLAX
  // ============================================
  class ParallaxEffect {
    constructor() {
      this.elements = [];
      this.init();
    }

    init() {
      // Éléments avec effet parallax
      const selectors = [
        '.hero-grid h1',
        '.hero-grid p',
        '.hero-card',
        '.section-head h2',
        '.cta'
      ];

      selectors.forEach(selector => {
        const elements = Utils.qsa(selector);
        elements.forEach(el => {
          el.dataset.parallax = 'true';
          this.elements.push(el);
        });
      });

      // Activer l'effet
      this.handleScroll = Utils.throttle(() => {
        const scrollY = window.pageYOffset;
        this.elements.forEach(el => {
          const rect = el.getBoundingClientRect();
          const center = rect.top + rect.height / 2;
          const windowCenter = window.innerHeight / 2;
          const distance = (center - windowCenter) / window.innerHeight;
          
          // Appliquer un petit déplacement
          const translateY = distance * CONFIG.PARALLAX_SPEED * 30;
          if (Math.abs(translateY) < 50) {
            el.style.transform = `translateY(${translateY}px)`;
          }
        });
      }, 50);
      
      window.addEventListener('scroll', this.handleScroll);
      window.addEventListener('resize', this.handleScroll);
    }

    destroy() {
      window.removeEventListener('scroll', this.handleScroll);
      window.removeEventListener('resize', this.handleScroll);
    }
  }

  // ============================================
  // 7. PARTICULES D'ARRIÈRE-PLAN
  // ============================================
  class ParticleBackground {
    constructor() {
      this.canvas = null;
      this.ctx = null;
      this.particles = [];
      this.animationFrame = null;
      this.isActive = false;
      this.init();
    }

    init() {
      // Créer le canvas si demandé
      const container = document.getElementById('home');
      if (!container) return;

      // Vérifier si les particules sont activées (via data attribute)
      if (container.dataset.particles === 'false') return;

      this.canvas = document.createElement('canvas');
      this.canvas.style.position = 'absolute';
      this.canvas.style.top = '0';
      this.canvas.style.left = '0';
      this.canvas.style.width = '100%';
      this.canvas.style.height = '100%';
      this.canvas.style.pointerEvents = 'none';
      this.canvas.style.zIndex = '0';
      
      // S'assurer que le container a une position relative
      container.style.position = 'relative';
      container.style.overflow = 'hidden';
      
      // Ajouter le canvas en premier enfant
      container.insertBefore(this.canvas, container.firstChild);
      
      this.ctx = this.canvas.getContext('2d');
      this.resize();
      
      window.addEventListener('resize', () => this.resize());
      
      // Démarrer
      this.isActive = true;
      this.createParticles();
      this.animate();
    }

    resize() {
      if (!this.canvas) return;
      const rect = this.canvas.parentElement.getBoundingClientRect();
      this.canvas.width = rect.width;
      this.canvas.height = rect.height;
    }

    createParticles() {
      const count = Math.min(30, Math.floor(window.innerWidth / 30));
      this.particles = [];
      
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: Math.random() * this.canvas.width,
          y: Math.random() * this.canvas.height,
          size: Utils.random(1.5, 4),
          speedX: Utils.random(-0.3, 0.3),
          speedY: Utils.random(-0.3, 0.3),
          opacity: Utils.random(0.15, 0.5),
          pulseSpeed: Utils.random(0.005, 0.02)
        });
      }
    }

    animate() {
      if (!this.isActive || !this.ctx) return;
      
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      
      const time = Date.now();
      
      this.particles.forEach(p => {
        // Mouvement
        p.x += p.speedX;
        p.y += p.speedY;
        
        // Rebond
        if (p.x < 0 || p.x > this.canvas.width) p.speedX *= -1;
        if (p.y < 0 || p.y > this.canvas.height) p.speedY *= -1;
        
        // Pulse d'opacité
        const pulse = Math.sin(time * p.pulseSpeed) * 0.3 + 0.7;
        const opacity = p.opacity * pulse;
        
        // Dessiner la particule
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        this.ctx.fillStyle = `rgba(255, 8, 8, ${opacity})`;
        this.ctx.fill();
      });
      
      // Dessiner quelques lignes entre les particules proches
      this.particles.forEach((p1, i) => {
        this.particles.slice(i + 1).forEach(p2 => {
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          
          if (distance < 150) {
            const opacity = (1 - distance / 150) * 0.15;
            this.ctx.beginPath();
            this.ctx.moveTo(p1.x, p1.y);
            this.ctx.lineTo(p2.x, p2.y);
            this.ctx.strokeStyle = `rgba(255, 8, 8, ${opacity})`;
            this.ctx.lineWidth = 0.5;
            this.ctx.stroke();
          }
        });
      });
      
      this.animationFrame = requestAnimationFrame(() => this.animate());
    }

    destroy() {
      this.isActive = false;
      if (this.animationFrame) {
        cancelAnimationFrame(this.animationFrame);
      }
      if (this.canvas && this.canvas.parentElement) {
        this.canvas.parentElement.removeChild(this.canvas);
      }
    }
  }

  // ============================================
  // 8. INDICATEUR DE SCROLL
  // ============================================
  class ScrollIndicator {
    constructor() {
      this.indicator = null;
      this.init();
    }

    init() {
      // Créer l'indicateur
      this.indicator = document.createElement('div');
      this.indicator.className = 'scroll-indicator';
      this.indicator.setAttribute('aria-hidden', 'true');
      this.indicator.innerHTML = `
        <span></span>
        <span></span>
        <span></span>
      `;
      
      // Ajouter au hero
      const hero = document.getElementById('home');
      if (hero) {
        hero.appendChild(this.indicator);
        this.indicator.style.display = 'flex';
      }
      
      // Masquer au scroll
      let hidden = false;
      const handleScroll = () => {
        const scrollY = window.pageYOffset;
        if (scrollY > 100 && !hidden) {
          this.indicator.style.opacity = '0';
          this.indicator.style.transform = 'translateY(20px)';
          hidden = true;
        } else if (scrollY <= 100 && hidden) {
          this.indicator.style.opacity = '1';
          this.indicator.style.transform = 'translateY(0)';
          hidden = false;
        }
      };
      
      window.addEventListener('scroll', Utils.throttle(handleScroll, 100));
    }
  }

  // ============================================
  // 9. GESTION DU MENU MOBILE (améliorée)
  // ============================================
  class MobileMenu {
    constructor() {
      this.toggle = document.getElementById('menuToggle');
      this.navLinks = document.getElementById('navLinks');
      this.isOpen = false;
      this.init();
    }

    init() {
      if (!this.toggle || !this.navLinks) return;

      // Ouvrir/fermer
      this.toggle.addEventListener('click', () => {
        this.toggleMenu();
      });

      // Fermer au clic extérieur
      document.addEventListener('click', (e) => {
        if (this.isOpen && 
            !this.navLinks.contains(e.target) && 
            !this.toggle.contains(e.target)) {
          this.closeMenu();
        }
      });

      // Fermer avec Escape
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.isOpen) {
          this.closeMenu();
        }
      });

      // Gérer le redimensionnement
      window.addEventListener('resize', () => {
        if (window.innerWidth >= 1024 && this.isOpen) {
          this.closeMenu();
        }
      });
    }

    toggleMenu() {
      if (this.isOpen) {
        this.closeMenu();
      } else {
        this.openMenu();
      }
    }

    openMenu() {
      this.navLinks.classList.add('open');
      this.toggle.setAttribute('aria-expanded', 'true');
      this.toggle.textContent = 'Fermer';
      this.isOpen = true;
      document.body.style.overflow = 'hidden';
    }

    closeMenu() {
      this.navLinks.classList.remove('open');
      this.toggle.setAttribute('aria-expanded', 'false');
      this.toggle.textContent = 'Menu';
      this.isOpen = false;
      document.body.style.overflow = '';
    }
  }

  // ============================================
  // 10. LAZY LOADING (chargement différé)
  // ============================================
  class LazyLoader {
    constructor() {
      this.images = [];
      this.init();
    }

    init() {
      // Images avec data-src
      const images = Utils.qsa('img[data-src]');
      images.forEach(img => {
        this.images.push(img);
      });

      if (this.images.length === 0) return;

      // Utiliser IntersectionObserver si disponible
      if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver((entries) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              this.loadImage(entry.target);
              observer.unobserve(entry.target);
            }
          });
        }, {
          threshold: 0.1
        });

        this.images.forEach(img => observer.observe(img));
      } else {
        // Fallback
        this.images.forEach(img => {
          if (Utils.isElementPartiallyVisible(img)) {
            this.loadImage(img);
          }
        });
        
        window.addEventListener('scroll', Utils.throttle(() => {
          this.images.forEach(img => {
            if (Utils.isElementPartiallyVisible(img) && !img.src) {
              this.loadImage(img);
            }
          });
        }, 200));
      }
    }

    loadImage(img) {
      const src = img.dataset.src;
      if (src) {
        img.src = src;
        img.removeAttribute('data-src');
        img.style.opacity = '0';
        img.addEventListener('load', () => {
          img.style.transition = 'opacity 0.5s ease';
          img.style.opacity = '1';
        });
      }
    }
  }

  // ============================================
  // 11. INITIALISATION
  // ============================================
  class App {
    constructor() {
      this.scrollAnimator = null;
      this.typingEffect = null;
      this.parallax = null;
      this.particles = null;
      this.scrollIndicator = null;
      this.mobileMenu = null;
      this.lazyLoader = null;
      
      this.init();
    }

    init() {
      // Démarrer les animations après le chargement du DOM
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => this.start());
      } else {
        this.start();
      }
    }

    start() {
      // Menu mobile
      this.mobileMenu = new MobileMenu();

      // Animations au scroll
      this.scrollAnimator = new ScrollAnimator();

      // Effet de frappe
      this.typingEffect = new TypingEffect();

      // Effet parallax
      this.parallax = new ParallaxEffect();

      // Particules d'arrière-plan
      this.particles = new ParticleBackground();

      // Indicateur de scroll
      this.scrollIndicator = new ScrollIndicator();

      // Lazy loading
      this.lazyLoader = new LazyLoader();

      // Animation de la section hero au chargement
      this.animateHero();

      // Gestion des performances (réduire les animations si l'utilisateur le souhaite)
      this.handleReducedMotion();

      console.log('🚀 Tasnim Solution - Animations activées');
    }

    animateHero() {
      const heroTitle = Utils.qs('.hero-grid h1');
      const heroBadge = Utils.qs('.hero-badge');
      const heroP = Utils.qs('.hero-grid > div > p');
      const heroActions = Utils.qs('.hero-actions');
      const heroCard = Utils.qs('.hero-card');

      // Animation séquentielle
      const elements = [heroBadge, heroTitle, heroP, heroActions, heroCard];
      
      elements.forEach((el, index) => {
        if (el) {
          el.style.opacity = '0';
          el.style.transform = 'translateY(30px)';
          el.style.transition = `opacity 0.8s ease ${index * 0.15}s, transform 0.8s ease ${index * 0.15}s`;
          
          setTimeout(() => {
            el.style.opacity = '1';
            el.style.transform = 'translateY(0)';
          }, 100);
        }
      });
    }

    handleReducedMotion() {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
      if (prefersReducedMotion.matches) {
        // Désactiver certaines animations
        document.querySelectorAll('.animate-on-scroll').forEach(el => {
          el.style.animation = 'none';
          el.style.opacity = '1';
          el.style.transform = 'none';
        });
        
        // Désactiver le parallax
        if (this.parallax) {
          this.parallax.destroy();
        }
        
        // Désactiver les particules
        if (this.particles) {
          this.particles.destroy();
        }
      }
    }

    // Rafraîchir les animations (utile après un changement de contenu)
    refresh() {
      if (this.scrollAnimator) {
        this.scrollAnimator.refresh();
      }
    }

    // Nettoyer
    destroy() {
      if (this.scrollAnimator) this.scrollAnimator.destroy();
      if (this.parallax) this.parallax.destroy();
      if (this.particles) this.particles.destroy();
    }
  }

  // ============================================
  // 12. DÉMARRAGE
  // ============================================
  // Créer une instance unique
  let app = null;

  // Démarrer
  app = new App();

  // Exposer l'application globalement (pour le débogage)
  window.TasnimApp = app;

})();