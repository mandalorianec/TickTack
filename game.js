var login = document.getElementById('login');
var game = document.getElementById('game');
var welcome = document.getElementById('welcome');
var ratingScreen = document.getElementById('ratingScreen');
var rating = document.getElementById('rating');
var field = document.getElementById('field');
var question = document.getElementById('question');
var result = document.getElementById('result');
var next = document.getElementById('next');
var end = document.getElementById('end');
var time = document.getElementById('time');
var testAnswer = document.getElementById('testAnswer');
var startPreview = document.getElementById('startPreview');
var collect = document.getElementById('collect');
var locations = document.querySelectorAll('.location');
var titles = ['Часы', 'Лампочки', 'Мышь'];
var limits = [90, 75, 60];
var errors = [[1.5, 1.5, 1, 1, 0.5], [1.5, 1, 1, 0.5, 0.5], [1, 1, 0.5, 0.5, 0.5]];
var rewards = [50, 100, 150];
var penalties = [10, 20, 30];
var player = '';
var testMode = false;
var playing = false;
var completed = [false, false, false];
var levelScores = [0, 0, 0];
var levelPassed = [false, false, false];
var roundResults = [];
var level = 0;
var round = 0;
var correct = 0;
var score = 0;
var passed = 0;
var deadline = 0;
var remaining = 0;
var timer = 0;
var lampTimer = 0;
var seconds = 0;
var start = 0;
var stage = '';
var action = null;
var flashTimers = [];
var mouse = null;
var cheeses = [];
var cheeseCount = 0;
var points = [];
var routeWidth = 18;
var dragging = false;
var leftRoute = false;
var pointer = null;
var previousX = 0;
var previousY = 0;

function random(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function roundTime(value) {
    return Math.round(value * 2) / 2;
}

function formatTime(value) {
    return roundTime(value).toFixed(1).replace('.', ',');
}

function position(element, x, y) {
    element.style.left = x + '%';
    element.style.top = y + '%';
}

function makeElement(tag, className, text) {
    var element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    field.appendChild(element);
    return element;
}

function showScreen(screen) {
    welcome.hidden = screen !== welcome;
    game.hidden = screen !== game;
    ratingScreen.hidden = screen !== ratingScreen;
    document.getElementById('openRating').hidden = screen !== welcome;
}

function showInfo() {
    document.getElementById('round').textContent = 'Задание: ' + round + '/5';
    document.getElementById('correct').textContent = 'Верно: ' + correct;
    document.getElementById('score').textContent = '★ ' + score;
    var bars = document.getElementById('progress').children;

    for (var i = 0; i < bars.length; i++) {
        if (roundResults[i] === true) {
            bars[i].className = 'right';
        } else if (roundResults[i] === false) {
            bars[i].className = 'wrong';
        } else if (i === round - 1) {
            bars[i].className = 'current';
        } else {
            bars[i].className = '';
        }
    }
}

function resumeTime() {
    if (!deadline) deadline = Date.now() + remaining;
}

function pauseTime() {
    if (deadline) remaining = Math.max(0, deadline - Date.now());
    deadline = 0;
}

function showTime() {
    var left;

    if (deadline) {
        left = Math.max(0, deadline - Date.now());
    } else {
        left = remaining;
    }
    time.textContent = stage === 'measure' || stage === 'preview' ? 'Время: скрыто' : 'Время: ' + formatTime(left / 1000) + ' с';
    if (deadline && left === 0) finishLevel('Время вышло.');
}

function stopFlashes() {
    for (var i = 0; i < flashTimers.length; i++) clearTimeout(flashTimers[i]);
    flashTimers = [];
}

function clearField() {
    stopRoundSound();
    stopFlashes();
    clearInterval(lampTimer);
    lampTimer = 0;
    dragging = false;
    pointer = null;
    action = null;
    cheeses = [];
    next.disabled = false;
    field.innerHTML = '';
    startPreview.hidden = true;
    collect.hidden = true;
}

function startLevel() {
    clearInterval(timer);
    correct = 0;
    round = 0;
    roundResults = [];
    deadline = 0;
    remaining = limits[level] * 1000;
    document.getElementById('title').textContent = titles[level];
    field.className = 'level-' + level;
    showScreen(game);
    startRound();
    timer = setInterval(showTime, 100);
}

function startRound() {
    if (remaining <= 0) {
        finishLevel('Время вышло.');
        return;
    }
    clearField();
    round++;
    stage = 'ready';
    next.hidden = true;
    testAnswer.hidden = !testMode;
    result.textContent = '';
    showInfo();
    if (level === 0) firstLevel();
    if (level === 1) secondLevel();
    if (level === 2) thirdLevel();
    showTime();
}

function addScore(value) {
    score += value;
    levelScores[level] += value;
}

function answer(elapsed, valid, failure) {
    if (stage !== 'measure') return;
    if (deadline && Date.now() >= deadline) {
        finishLevel('Время вышло.');
        return;
    }
    pauseTime();
    stage = 'answered';
    testAnswer.hidden = true;
    collect.hidden = true;
    startPreview.hidden = true;
    action = null;
    var difference = Math.abs(roundTime(elapsed) - seconds);
    var message = 'Нужно: ' + formatTime(seconds) + ' с. Получилось: ' + formatTime(elapsed) + ' с. Погрешность: ' + formatTime(difference) + ' с. ';
    var success = difference <= errors[level][round - 1] && valid;
    if (success) {
        correct++;
        addScore(rewards[level]);
        roundResults.push(true);
        result.textContent = message + 'Верно! +' + rewards[level] + ' баллов.';
    } else {
        addScore(-penalties[level]);
        roundResults.push(false);
        if (!valid) message += (failure || 'Мышка не прошла по дорожке до норки.') + ' ';
        result.textContent = message + 'Ошибка. −' + penalties[level] + ' баллов.';
    }
    if (level === 2 && cheeseCount > 0) result.textContent += ' Сыр: +' + (cheeseCount * 20) + ' баллов.';
    showInfo();
    next.textContent = round === 5 ? 'К карте' : 'Следующее задание';
    next.hidden = false;
    if (level === 1) showLampResult(success);
    playRoundSound(success);
    showTime();
}

function firstLevel() {
    seconds = random(3, 5 + Math.floor((round + 1) / 2));
    question.textContent = 'Нажмите «Старт», затем «Стоп» через ' + seconds + ' с. Часы идут с неправильной скоростью. Можно использовать пробел.';
    field.innerHTML = '<svg class="scenery" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 80 Q20 58 45 80 T100 72 V100 H0Z" fill="#bfd499"/><path d="M12 82 V60 M87 83 V58" stroke="#98774f" stroke-width="2"/><path d="M12 40 L5 66 H19Z M87 38 L80 64 H94Z" fill="#799d63"/></svg>';
    var tower = makeElement('div', 'tower', '');
    tower.innerHTML = '<div class="object clock"><span class="clock-top">12</span><span class="clock-right">3</span><span class="clock-bottom">6</span><span class="clock-left">9</span><div class="hand"></div></div>';
    var hand = tower.querySelector('.hand');
    var speeds = [[50, 70], [45, 80], [40, 85], [35, 95], [30, 110]];
    hand.style.animationDuration = speeds[round - 1][random(0, 1)] + 's';
    var button = makeElement('button', 'object', 'Старт');
    position(button, random(23, 77), 87);
    action = function () {
        if (stage === 'ready') {
            resumeTime();
            stage = 'measure';
            start = performance.now();
            hand.style.animationPlayState = 'running';
            button.textContent = 'Стоп';
            showTime();
        } else if (stage === 'measure') {
            hand.style.animationPlayState = 'paused';
            button.disabled = true;
            answer((performance.now() - start) / 1000, true);
        }
    };
    button.addEventListener('click', function () { if (action) action(); });
}

function flashLamp(lamp, delay) {
    flashTimers.push(setTimeout(function () { lamp.classList.add('on'); }, delay));
    flashTimers.push(setTimeout(function () { lamp.classList.remove('on'); }, delay + 250));
}

function secondLevel() {
    seconds = random(2, 4 + Math.floor(round / 3));
    stage = 'waiting';
    var counts = [2, 3, 3, 4, 5];
    var count = counts[round - 1];
    var target = random(1, count);
    var lamps = [];
    var places = [];
    var phases = [];
    question.textContent = 'Следите за лампочкой №' + target + '. Запомните интервал между её вспышками. Нажмите «Старт», когда будете готовы.';
    field.innerHTML = '<svg class="scenery" viewBox="0 0 100 100" preserveAspectRatio="none"><circle cx="88" cy="13" r="5" fill="#f3e7ae"/><g fill="#d5d9a5"><circle cx="8" cy="10" r=".5"/><circle cx="35" cy="20" r=".5"/><circle cx="60" cy="9" r=".5"/><circle cx="78" cy="35" r=".5"/><circle cx="20" cy="48" r=".5"/></g><path d="M0 84 Q25 68 50 85 T100 77 V100 H0Z" fill="#375947"/></svg>';
    for (var i = 0; i < count; i++) places.push(i);
    for (var i = 0; i < count; i++) {
        var item = makeElement('button', 'object lamp', i + 1);
        item.setAttribute('aria-label', 'Лампочка №' + (i + 1));
        item.disabled = true;
        var index = random(0, places.length - 1);
        var slot = places.splice(index, 1)[0];
        var x = (slot + 0.5) * 100 / count;
        phases.push([x, random(35, 65), random(0, 628) / 100]);
        position(item, x, phases[i][1]);
        lamps.push(item);
    }
    var motionStart = performance.now();
    lampTimer = setInterval(function () {
        var elapsed = (performance.now() - motionStart) / 1000;
        for (var i = 0; i < lamps.length; i++) {
            var angle = elapsed * (0.7 + round * 0.3 + i * 0.09) + phases[i][2];
            var x = phases[i][0] + Math.sin(angle) * Math.min(7, 24 / count);
            var y = phases[i][1] + Math.cos(angle) * (8 + round * 2);
            position(lamps[i], x, y);
        }
    }, 30);
    var lamp = lamps[target - 1];
    startPreview.hidden = false;
    action = function () {
        if (stage !== 'waiting') return;
        startPreview.hidden = true;
        stage = 'preview';
        resumeTime();
        question.textContent = 'Запомните интервал между вспышками лампочки №' + target + '.';
        flashLamp(lamp, 500);
        flashLamp(lamp, 500 + seconds * 1000);
        for (var i = 0; i < lamps.length; i++) {
            if (lamps[i] !== lamp) {
                flashLamp(lamps[i], random(800, 500 + seconds * 500 - 150));
                flashLamp(lamps[i], random(500 + seconds * 500 + 150, 500 + seconds * 1000 - 300));
            }
        }
        flashTimers.push(setTimeout(function () {
            lamp.disabled = false;
            stage = 'ready';
            question.textContent = 'Нажмите на лампочку №' + target + ' два раза с таким же интервалом.';
            showTime();
        }, 750 + seconds * 1000));
        showTime();
    };
    lamp.addEventListener('click', function () {
        if (stage === 'ready') {
            start = performance.now();
            stage = 'measure';
            flashLamp(lamp, 0);
            question.textContent = 'Нажмите на неё второй раз через запомненный интервал.';
            showTime();
        } else if (stage === 'measure') {
            lamp.disabled = true;
            flashLamp(lamp, 0);
            answer((performance.now() - start) / 1000, true);
        }
    });
}

function showLampResult(success) {
    stopFlashes();
    clearInterval(lampTimer);
    lampTimer = 0;
    var lamps = field.querySelectorAll('.lamp');
    var colors = ['#f7d76b', '#92e6a7', '#8dd8ff', '#e8a7f6', '#ffb28a'];
    for (var i = 0; i < lamps.length; i++) {
        lamps[i].disabled = true;
        lamps[i].classList.remove('on');
        position(lamps[i], (i + 0.5) * 100 / lamps.length, 68);
        var color = random(0, colors.length - 1);
        lamps[i].style.setProperty('--first-color', colors[color]);
        lamps[i].style.setProperty('--second-color', colors[(color + random(1, colors.length - 1)) % colors.length]);
        if (success) lamps[i].classList.add('lamp-success');
        else lamps[i].classList.add('lamp-error');
    }
    question.textContent = 'Задание завершено. Посмотрите результат.';
    var summary = makeElement('div', 'round-summary', result.textContent);
    if (success) summary.classList.add('summary-success');
    else summary.classList.add('summary-error');
    next.disabled = true;
    flashTimers.push(setTimeout(function () {
        for (var i = 0; i < lamps.length; i++) {
            lamps[i].classList.remove('lamp-success', 'lamp-error');
        }
        next.disabled = false;
    }, 5000));
}

function thirdLevel() {
    seconds = random(3, 5);
    stage = 'sleep';
    cheeseCount = 0;
    collect.hidden = false;
    collect.disabled = true;
    question.textContent = 'Разбудите мышку двойным нажатием. Проведите её до норки за ' + seconds + ' с. Каждый сыр: +20 баллов. Не сходите с дорожки.';
    points = [];
    var count = round + 2;
    routeWidth = 26 - round * 2;
    var y = random(20, 80);
    for (var i = 0; i < count; i++) {
        var x = 10 + 80 * i / (count - 1);
        if (i > 0) {
            var newY = random(20, 80);
            while (Math.abs(newY - y) < 15) newY = random(20, 80);
            y = newY;
        }
        if (i > 0 && i < count - 1) x += random(-4, 4);
        points.push([x, y]);
    }
    if (random(0, 1) === 0) points.reverse();
    var path = '';
    for (var i = 0; i < points.length; i++) path += points[i][0] + ',' + points[i][1] + ' ';
    field.innerHTML = '<svg class="route" viewBox="0 0 100 100" preserveAspectRatio="none"><g stroke="#8eaf72" stroke-width=".6" fill="none"><path d="M5 10 l2 -3 1 4 2 -3 M90 10 l2 -3 1 4 2 -3 M5 91 l2 -3 1 4 2 -3 M90 91 l2 -3 1 4 2 -3"/></g><polyline points="' + path + '" fill="none" stroke="#ad996d" stroke-width="' + (routeWidth + 1) + '" stroke-linejoin="round" stroke-linecap="round"/><polyline points="' + path + '" fill="none" stroke="#e9d39f" stroke-width="' + routeWidth + '" stroke-linejoin="round" stroke-linecap="round"/><polyline points="' + path + '" fill="none" stroke="#bca374" stroke-width="0.5" stroke-dasharray="2 2"/></svg>';
    var hole = makeElement('div', 'object hole', '');
    position(hole, points[points.length - 1][0], points[points.length - 1][1]);
    spawnCheeses();
    mouse = makeElement('button', 'object mouse sleeping', '🐭');
    mouse.setAttribute('aria-label', 'Мышка');
    position(mouse, points[0][0], points[0][1]);
    var lastTap = 0;
    function wakeMouse() {
        if (stage !== 'sleep') return;
        mouse.classList.remove('sleeping');
        stage = 'ready';
        question.textContent = 'Проведите мышку до норки за ' + seconds + ' с. Сыр: пробел или кнопка вторым пальцем. Не сходите с дорожки.';
        showTime();
    }
    mouse.addEventListener('dblclick', wakeMouse);
    mouse.addEventListener('pointerup', function (event) {
        if (event.pointerType === 'mouse' || stage !== 'sleep') return;
        var now = performance.now();
        if (lastTap && now - lastTap < 500) wakeMouse();
        lastTap = now;
    });
    mouse.addEventListener('pointerdown', function (event) {
        if (stage !== 'ready' || event.button !== 0) return;
        resumeTime();
        stage = 'measure';
        start = performance.now();
        dragging = true;
        leftRoute = false;
        pointer = event.pointerId;
        previousX = points[0][0];
        previousY = points[0][1];
        mouse.setPointerCapture(pointer);
        collect.disabled = false;
        showTime();
    });
}

function spawnCheeses() {
    var count = random(2, 4);
    var candidates = [];
    var first = points[0];
    var last = points[points.length - 1];
    for (var x = 8; x <= 92; x += 4) {
        for (var y = 10; y <= 90; y += 4) {
            if (Math.hypot(x - first[0], y - first[1]) < 12) continue;
            if (Math.hypot(x - last[0], y - last[1]) < 12) continue;
            candidates.push([x, y]);
        }
    }
    for (var i = 0; i < count; i++) {
        var available = [];
        for (var j = 0; j < candidates.length; j++) {
            var point = candidates[j];
            if (i === 0 && !nearRoute(point[0], point[1])) continue;
            if (i === 1 && nearRoute(point[0], point[1], 8)) continue;
            available.push(point);
        }
        if (available.length === 0) available = candidates;
        if (available.length === 0) break;
        var chosen = available[random(0, available.length - 1)];
        var cheese = makeElement('span', 'object cheese', '🧀');
        position(cheese, chosen[0], chosen[1]);
        cheeses.push({ element: cheese, x: chosen[0], y: chosen[1], taken: false });
        candidates = candidates.filter(function (point) {
            return Math.hypot(point[0] - chosen[0], point[1] - chosen[1]) >= 14;
        });
    }
}

function nearRoute(x, y, margin) {
    if (!margin) margin = 0;
    for (var i = 0; i < points.length - 1; i++) {
        var a = points[i];
        var b = points[i + 1];
        var dx = b[0] - a[0];
        var dy = b[1] - a[1];
        var part = ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy);
        part = Math.max(0, Math.min(1, part));
        var distance = Math.hypot(x - a[0] - part * dx, y - a[1] - part * dy);
        if (distance <= routeWidth / 2 + margin) return true;
    }
    return false;
}

function moveMouse(event) {
    var rect = field.getBoundingClientRect();
    var x = (event.clientX - rect.left - field.clientLeft) / field.clientWidth * 100;
    var y = (event.clientY - rect.top - field.clientTop) / field.clientHeight * 100;
    var marginX = Math.min(50, mouse.offsetWidth / field.clientWidth * 50);
    var marginY = Math.min(50, mouse.offsetHeight / field.clientHeight * 50);
    x = Math.max(marginX, Math.min(100 - marginX, x));
    y = Math.max(marginY, Math.min(100 - marginY, y));
    var steps = Math.max(1, Math.ceil(Math.hypot(x - previousX, y - previousY) / 2));
    for (var i = 1; i <= steps; i++) {
        var testX = previousX + (x - previousX) * i / steps;
        var testY = previousY + (y - previousY) * i / steps;
        if (!nearRoute(testX, testY)) leftRoute = true;
    }
    previousX = x;
    previousY = y;
    position(mouse, x, y);
}

function mouseDefeat() {
    var elapsed = (performance.now() - start) / 1000;
    dragging = false;
    if (pointer !== null && mouse.hasPointerCapture(pointer)) mouse.releasePointerCapture(pointer);
    pointer = null;
    mouse.disabled = true;
    answer(elapsed, false, 'Мышка сошла с дорожки.');
    if (stage !== 'answered') return;
    mouse.innerHTML = '<svg class="defeat-face" viewBox="0 0 48 48" aria-hidden="true"><circle cx="11" cy="12" r="9" fill="#a5a3a8"/><circle cx="37" cy="12" r="9" fill="#a5a3a8"/><circle cx="11" cy="12" r="5" fill="#e9b5b7"/><circle cx="37" cy="12" r="5" fill="#e9b5b7"/><path d="M24 7 C10 7 6 19 10 29 Q13 39 24 44 Q35 39 38 29 C42 19 38 7 24 7Z" fill="#b9b7bb"/><g stroke="#473b35" stroke-width="2.4" stroke-linecap="round"><path d="M15 24 l6 6 m0 -6 l-6 6 M27 24 l6 6 m0 -6 l-6 6"/></g><ellipse cx="24" cy="39" rx="4" ry="3" fill="#d68f96"/></svg>';
    mouse.classList.add('mouse-defeat');
    var sword = makeElement('span', 'object defeat-sword', '🗡️');
    sword.setAttribute('aria-hidden', 'true');
    var swordX = previousX + 10;
    if (swordX > 90) swordX = previousX - 10;
    position(sword, Math.max(8, Math.min(92, swordX)), Math.max(12, Math.min(85, previousY)));
    next.disabled = true;
    flashTimers.push(setTimeout(function () {
        mouse.hidden = true;
        sword.remove();
        next.disabled = false;
    }, 1500));
}

function collectCheese() {
    if (level !== 2 || stage !== 'measure' || !dragging) return;
    if (deadline && Date.now() >= deadline) return;
    var nearest = null;
    var distance = 8;
    for (var i = 0; i < cheeses.length; i++) {
        var cheese = cheeses[i];
        if (cheese.taken) continue;
        var current = Math.hypot(previousX - cheese.x, previousY - cheese.y);
        if (current <= distance) {
            nearest = cheese;
            distance = current;
        }
    }
    if (!nearest) return;
    if (!nearRoute(previousX, previousY) || !nearRoute(nearest.x, nearest.y)) {
        leftRoute = true;
        nearest.taken = true;
        nearest.element.hidden = true;
        mouseDefeat();
        return;
    }
    if (leftRoute) return;
    nearest.taken = true;
    nearest.element.hidden = true;
    cheeseCount++;
    collect.disabled = cheeseCount === cheeses.length;
    addScore(20);
    result.textContent = 'Сыр собран! +20 баллов. Всего: ' + cheeseCount + '/' + cheeses.length + '.';
    showInfo();
}

function updateMap(message) {
    var count = 0;
    for (var i = 0; i < locations.length; i++) {
        if (completed[i]) count++;
        locations[i].disabled = completed[i];
        locations[i].querySelector('.location-status').textContent = completed[i] ? (levelPassed[i] ? 'Пройдено: ' : 'Завершено: ') + levelScores[i] + ' б.' : 'Уровень ' + (i + 1);
    }
    document.getElementById('mapScore').textContent = '★ ' + score + ' · ' + count + '/3';
    document.getElementById('finishAdventure').hidden = !playing;
    document.getElementById('mapMessage').textContent = message || 'Выберите любое испытание. Для прохождения – 3 верных задания из 5.';
}

function finishLevel(reason) {
    if (game.hidden || completed[level]) return;
    clearInterval(timer);
    pauseTime();
    clearField();
    stage = 'between';
    completed[level] = true;
    levelPassed[level] = correct >= 3;
    if (levelPassed[level]) passed++;
    var message = titles[level] + ': ' + reason + ' Верно ' + correct + ' из 5. ' + (levelPassed[level] ? 'Уровень пройден!' : 'Уровень не пройден.');
    if (completed[0] && completed[1] && completed[2]) finishGame('Все испытания завершены.');
    else {
        showScreen(welcome);
        updateMap(message);
    }
}

function finishGame(reason) {
    if (!playing) return;
    clearInterval(timer);
    clearField();
    pauseTime();
    stage = 'finished';
    playing = false;
    var games = JSON.parse(localStorage.getItem('rating') || '[]');
    var record = { name: player, score: score, levels: passed, reason: reason, levelScores: levelScores.slice() };
    if (testMode) record.reason += ' Режим проверки: вне рейтинга.';
    else {
        games.push(record);
        localStorage.setItem('rating', JSON.stringify(games));
    }
    localStorage.setItem('lastResult', JSON.stringify(record));
    showRating(record);
}

function resetGame() {
    playing = false;
    player = '';
    completed = [false, false, false];
    levelPassed = [false, false, false];
    levelScores = [0, 0, 0];
    score = 0;
    passed = 0;
    document.getElementById('name').disabled = false;
    document.getElementById('testMode').disabled = false;
    updateMap();
}

login.addEventListener('submit', function (event) {
    event.preventDefault();
    var name = document.getElementById('name').value.trim();
    if (!name) {
        document.getElementById('name').focus();
        return;
    }
    var chosen = 0;

    if (event.submitter) {
        chosen = Number(event.submitter.getAttribute('data-level'));
    }
    if (completed[chosen]) return;
    if (!playing) {
        player = name;
        testMode = document.getElementById('testMode').checked;
        playing = true;
        localStorage.setItem('player', player);
        localStorage.removeItem('lastResult');
        document.getElementById('name').disabled = true;
        document.getElementById('testMode').disabled = true;
        document.getElementById('player').textContent = player;
    }
    level = chosen;
    startLevel();
});

document.getElementById('openRating').addEventListener('click', function () { showRating(null); });
document.getElementById('restart').addEventListener('click', function () {
    if (!playing) resetGame();
    showScreen(welcome);
});
document.getElementById('finishAdventure').addEventListener('click', function () { finishGame('Игра завершена досрочно.'); });
document.getElementById('backMap').addEventListener('click', function () { finishLevel('Уровень завершён досрочно.'); });
end.addEventListener('click', function () { finishLevel('Уровень завершён досрочно.'); });
startPreview.addEventListener('click', function () { if (action) action(); });
next.addEventListener('click', function () {
    if (stage !== 'answered' || next.disabled) return;
    if (round === 5) finishLevel('Все задания выполнены.');
    else startRound();
});
testAnswer.addEventListener('click', function () {
    if (!testMode || testAnswer.hidden) return;
    if (level === 2 && dragging && leftRoute) {
        mouseDefeat();
        return;
    }
    if (level !== 1) clearField();
    stage = 'measure';
    answer(seconds, true);
});
collect.addEventListener('pointerdown', function (event) {
    event.preventDefault();
    collectCheese();
});
collect.addEventListener('click', collectCheese);
document.addEventListener('keydown', function (event) {
    if (game.hidden || event.code !== 'Space' || event.repeat) return;
    if (level === 2 && dragging) {
        event.preventDefault();
        collectCheese();
    }
});
document.addEventListener('pointermove', function (event) {
    if (dragging && event.pointerId === pointer) moveMouse(event);
});
document.addEventListener('pointerup', function (event) {
    if (!dragging || event.pointerId !== pointer) return;
    moveMouse(event);
    if (!dragging || stage !== 'measure') return;
    if (leftRoute) {
        mouseDefeat();
        return;
    }
    dragging = false;
    var distance = Math.hypot(previousX - points[points.length - 1][0], previousY - points[points.length - 1][1]);
    mouse.disabled = true;
    answer((performance.now() - start) / 1000, !leftRoute && distance <= 6);
});
document.addEventListener('pointercancel', function (event) {
    if (!dragging || event.pointerId !== pointer) return;
    if (leftRoute) {
        mouseDefeat();
        return;
    }
    dragging = false;
    mouse.disabled = true;
    answer((performance.now() - start) / 1000, false);
});

function showRating(last) {
    rating.innerHTML = '';
    showScreen(ratingScreen);
    document.getElementById('final').hidden = !last;
    document.getElementById('restart').textContent = last ? 'Заново' : 'К карте';
    var games = JSON.parse(localStorage.getItem('rating') || '[]');
    if (last) {
        document.getElementById('finalResult').textContent = last.name + ': ' + last.score + ' баллов. Пройдено ' + last.levels + '/3. ' + last.reason;
        var breakdown = document.getElementById('breakdown');
        breakdown.innerHTML = '';
        for (var i = 0; i < titles.length; i++) {
            var item = document.createElement('span');
            item.textContent = titles[i] + ': ' + last.levelScores[i] + ' б.';
            breakdown.appendChild(item);
        }
    }
    games.sort(function (a, b) { return b.score - a.score; });
    document.getElementById('empty').hidden = games.length !== 0;
    for (var i = 0; i < games.length; i++) {
        var row = document.createElement('tr');
        var values = [i + 1, games[i].name, games[i].score, games[i].levels + '/3'];
        for (var j = 0; j < values.length; j++) {
            var cell = document.createElement('td');
            cell.textContent = values[j];
            row.appendChild(cell);
        }
        rating.appendChild(row);
    }
}
