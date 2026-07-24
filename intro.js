document.addEventListener('DOMContentLoaded', () => {
    const container = document.querySelector('.particles');
    
    // Create particles for cinematic effect
    for (let i = 0; i < 50; i++) {
        createParticle(container);
    }

    // Set timeout to transition to the main page after 5 seconds
    setTimeout(() => {
        document.body.classList.add('fade-out');
        setTimeout(() => {
            // Redirect to the actual index page
            window.location.href = 'html/index.html';
        }, 800);
    }, 5000);
});

function createParticle(container) {
    const particle = document.createElement('div');
    particle.className = 'particle';
    
    const size = Math.random() * 3 + 1;
    const left = Math.random() * 100;
    const duration = Math.random() * 3 + 2;
    const delay = Math.random() * 5;

    particle.style.width = `${size}px`;
    particle.style.height = `${size}px`;
    particle.style.left = `${left}%`;
    particle.style.bottom = `-20px`;
    particle.style.animationDuration = `${duration}s`;
    particle.style.animationDelay = `${delay}s`;
    particle.style.background = Math.random() > 0.5 ? '#ffd700' : '#ffffff';
    
    container.appendChild(particle);
}
