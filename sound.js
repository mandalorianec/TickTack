var soundButton = document.getElementById('soundToggle');
var soundEnabled = true;
var soundContext = null;
var soundNotes = [];
var soundVersion = 0;

try {
    soundEnabled = localStorage.getItem('soundEnabled') !== 'false';
} catch (error) {}

function updateSoundButton() {
    soundButton.textContent = soundEnabled ? 'Звук: вкл.' : 'Звук: выкл.';
    soundButton.setAttribute('aria-pressed', String(soundEnabled));
}

function prepareSound() {
    if (!soundEnabled) return;
    var AudioClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioClass) return;
    try {
        if (!soundContext) soundContext = new AudioClass();
        if (soundContext.state === 'suspended') return soundContext.resume();
    } catch (error) {}
}

function stopRoundSound() {
    soundVersion++;
    for (var i = 0; i < soundNotes.length; i++) {
        try {
            soundNotes[i].stop();
        } catch (error) {}
        soundNotes[i].disconnect();
    }
    soundNotes = [];
}

function soundNote(frequency, endFrequency, delay, duration, volume, type) {
    var oscillator = soundContext.createOscillator();
    var gain = soundContext.createGain();
    var begin = soundContext.currentTime + delay;
    var endTime = begin + duration;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, begin);
    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, endTime);
    gain.gain.setValueAtTime(0.001, begin);
    gain.gain.exponentialRampToValueAtTime(volume, begin + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, endTime);
    oscillator.connect(gain);
    gain.connect(soundContext.destination);
    soundNotes.push(oscillator);
    oscillator.onended = function () {
        oscillator.disconnect();
        gain.disconnect();
        var index = soundNotes.indexOf(oscillator);
        if (index !== -1) soundNotes.splice(index, 1);
    };
    oscillator.start(begin);
    oscillator.stop(endTime);
}

function playRoundSound(success) {
    stopRoundSound();
    if (!soundEnabled) return;
    var version = soundVersion;
    function play() {
        if (!soundEnabled || version !== soundVersion || !soundContext || soundContext.state !== 'running') return;
        if (success) {
            soundNote(523, 587, 0, 0.20, 0.13, 'sine');
            soundNote(659, 698, 0.20, 0.20, 0.13, 'triangle');
            soundNote(784, 880, 0.40, 0.25, 0.13, 'sine');
            soundNote(1047, 1047, 0.65, 0.80, 0.10, 'triangle');
            soundNote(784, 784, 0.65, 0.70, 0.055, 'sine');
        } else {
            soundNote(392, 330, 0, 0.34, 0.13, 'triangle');
            soundNote(330, 262, 0.34, 0.34, 0.13, 'triangle');
            soundNote(262, 131, 0.68, 0.92, 0.12, 'triangle');
        }
    }
    try {
        var pending = prepareSound();
        if (pending) pending.then(play).catch(function () {});
        else play();
    } catch (error) {}
}

function unlockSound() {
    var pending = prepareSound();
    if (pending) pending.catch(function () {});
}

document.addEventListener('pointerdown', unlockSound, true);
document.addEventListener('keydown', unlockSound, true);
soundButton.addEventListener('click', function () {
    soundEnabled = !soundEnabled;
    try {
        localStorage.setItem('soundEnabled', String(soundEnabled));
    } catch (error) {}
    if (soundEnabled) unlockSound();
    else stopRoundSound();
    updateSoundButton();
});
updateSoundButton();
