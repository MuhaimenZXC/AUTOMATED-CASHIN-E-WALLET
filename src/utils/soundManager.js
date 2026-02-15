// Sound utility for kiosk feedback
// Uses Web Audio API for reliable playback

class SoundManager {
    constructor() {
        this.audioContext = null;
        this.sounds = {};
        this.enabled = true;
    }

    init() {
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    // Generate a beep sound programmatically
    beep(frequency = 800, duration = 150, volume = 0.3) {
        if (!this.enabled) return;
        this.init();

        try {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            oscillator.type = 'sine';
            oscillator.frequency.value = frequency;
            gainNode.gain.value = volume;

            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + duration / 1000);
        } catch (e) {
            console.log('Sound playback failed:', e);
        }
    }

    // Button click sound
    click() {
        this.beep(600, 50, 0.2);
    }

    // Success sound (ascending tones)
    success() {
        if (!this.enabled) return;
        this.init();

        try {
            const now = this.audioContext.currentTime;
            [523, 659, 784].forEach((freq, i) => {
                const osc = this.audioContext.createOscillator();
                const gain = this.audioContext.createGain();
                osc.connect(gain);
                gain.connect(this.audioContext.destination);
                osc.type = 'sine';
                osc.frequency.value = freq;
                gain.gain.value = 0.2;
                osc.start(now + i * 0.15);
                osc.stop(now + i * 0.15 + 0.2);
            });
        } catch (e) {
            console.log('Sound playback failed:', e);
        }
    }

    // Error sound (descending tones)
    error() {
        if (!this.enabled) return;
        this.init();

        try {
            const now = this.audioContext.currentTime;
            [400, 300].forEach((freq, i) => {
                const osc = this.audioContext.createOscillator();
                const gain = this.audioContext.createGain();
                osc.connect(gain);
                gain.connect(this.audioContext.destination);
                osc.type = 'square';
                osc.frequency.value = freq;
                gain.gain.value = 0.15;
                osc.start(now + i * 0.2);
                osc.stop(now + i * 0.2 + 0.2);
            });
        } catch (e) {
            console.log('Sound playback failed:', e);
        }
    }

    // Bill accepted sound
    billAccepted() {
        this.beep(880, 100, 0.25);
        setTimeout(() => this.beep(1047, 100, 0.25), 100);
    }

    // Coin accepted sound
    coinAccepted() {
        this.beep(1200, 80, 0.2);
    }

    // Countdown tick (every 10 seconds during grace period)
    countdownTick() {
        this.beep(500, 80, 0.15);
    }

    // Warning sound (at 10 seconds remaining)
    countdownWarning() {
        if (!this.enabled) return;
        this.init();

        try {
            const now = this.audioContext.currentTime;
            // Triple beep for urgency
            [0, 0.15, 0.3].forEach((delay) => {
                const osc = this.audioContext.createOscillator();
                const gain = this.audioContext.createGain();
                osc.connect(gain);
                gain.connect(this.audioContext.destination);
                osc.type = 'square';
                osc.frequency.value = 800;
                gain.gain.value = 0.2;
                osc.start(now + delay);
                osc.stop(now + delay + 0.1);
            });
        } catch (e) {
            console.log('Sound playback failed:', e);
        }
    }

    // Money added during grace period (encouraging sound)
    graceMoneyAdded() {
        this.beep(660, 100, 0.25);
        setTimeout(() => this.beep(880, 150, 0.3), 100);
    }

    // Target reached during grace (celebration)
    targetReached() {
        if (!this.enabled) return;
        this.init();

        try {
            const now = this.audioContext.currentTime;
            [523, 659, 784, 1047].forEach((freq, i) => {
                const osc = this.audioContext.createOscillator();
                const gain = this.audioContext.createGain();
                osc.connect(gain);
                gain.connect(this.audioContext.destination);
                osc.type = 'sine';
                osc.frequency.value = freq;
                gain.gain.value = 0.25;
                osc.start(now + i * 0.12);
                osc.stop(now + i * 0.12 + 0.15);
            });
        } catch (e) {
            console.log('Sound playback failed:', e);
        }
    }

    setEnabled(enabled) {
        this.enabled = enabled;
    }
}

// Singleton instance
const soundManager = new SoundManager();

export default soundManager;
