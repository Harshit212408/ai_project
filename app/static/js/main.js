document.addEventListener('DOMContentLoaded', () => {
    // ── Mobile Navbar Toggle ──
    const navToggle = document.getElementById('navToggle');
    const navLinks = document.getElementById('navLinks');

    if (navToggle) {
        navToggle.addEventListener('click', () => {
            navLinks.classList.toggle('nav-active');
            navToggle.classList.toggle('toggle-active');
        });
    }

    // ── Navbar Scroll Effect ──
    const navbar = document.getElementById('navbar');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.style.boxShadow = 'var(--shadow)';
            navbar.style.padding = '0.75rem 0';
        } else {
            navbar.style.boxShadow = 'none';
            navbar.style.padding = '1rem 0';
        }
    });

    // ── Flash Message Auto-Hide ──
    const flashContainer = document.getElementById('flashContainer');
    if (flashContainer) {
        setTimeout(() => {
            const flashes = flashContainer.querySelectorAll('.flash');
            flashes.forEach(f => {
                f.style.opacity = '0';
                f.style.transform = 'translateY(-20px)';
                setTimeout(() => f.remove(), 500);
            });
        }, 5000);
    }
});
