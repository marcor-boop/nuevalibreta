// Va antes que la página para que no parpadee con otro color al abrir.
document.documentElement.dataset.tema = localStorage.getItem('nuevalibreta-tema') ?? 'verde';
