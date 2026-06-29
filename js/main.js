// main.js - Entry point for the game

(function() {
    'use strict';
    
    // Wait for DOM to be ready
    document.addEventListener('DOMContentLoaded', function() {
        // Get canvas
        const canvas = document.getElementById('gameCanvas');
        
        if (!canvas) {
            console.error('Canvas element not found!');
            return;
        }
        
        // Set canvas size
        canvas.width = 800;
        canvas.height = 600;
        
        // Disable context menu on right click
        canvas.addEventListener('contextmenu', function(e) {
            e.preventDefault();
        });
        
        // Initialize and start game
        Game.init(canvas);
        Game.start();
        
        // Show title screen
        Game.state = 'title';
        
        console.log('Dungeon Crawler game initialized');
    });
})();
