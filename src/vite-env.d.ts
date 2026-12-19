/// <reference types="vite/client" />

// O pixi.js publica este módulo sem tipos: ele só registra funções, sem exportar nada.
declare module 'pixi.js/unsafe-eval'
