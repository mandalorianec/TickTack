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
// Тут инициализируем параметры игры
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
var cheese = null;
var cheeseX = 0;
var cheeseY = 0;
var cheeseTaken = false;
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

function clearField() {
    for (var i = 0; i < flashTimers.length; i++) clearTimeout(flashTimers[i]);
    flashTimers = [];
    clearInterval(lampTimer);
    lampTimer = 0;
    dragging = false;
    pointer = null;
    action = null;
    cheese = null;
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

function answer(elapsed, valid) {
    if (stage !== 'measure') return;
    if (deadline && Date.now() >= deadline) {
        finishLevel('Время вышло.');
        return;
    }
    pauseTime();
    stage = 'answered';
    testAnswer.hidden = true;
    collect.hidden = true;
    action = null;
    var difference = Math.abs(roundTime(elapsed) - seconds);
    var message = 'Нужно: ' + formatTime(seconds) + ' с. Получилось: ' + formatTime(elapsed) + ' с. ';
    if (difference <= errors[level][round - 1] && valid) {
        correct++;
        addScore(rewards[level]);
        roundResults.push(true);
        result.textContent = message + 'Верно! +' + rewards[level] + ' баллов.';
    } else {
        addScore(-penalties[level]);
        roundResults.push(false);
        if (!valid) message += 'Мышка не прошла по дорожке до норки. ';
        result.textContent = message + 'Ошибка. −' + penalties[level] + ' баллов.';
    }
    if (level === 2 && cheeseTaken) result.textContent += ' Сыр: +20.';
    showInfo();
    next.textContent = round === 5 ? 'К карте' : 'Следующее задание';
    next.hidden = false;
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

function thirdLevel() {
    seconds = random(3, 5);
    stage = 'sleep';
    cheeseTaken = false;
    collect.hidden = false;
    collect.disabled = true;
    question.textContent = 'Разбудите мышку двойным нажатием. Проведите её до норки за ' + seconds + ' с. Сыр можно собрать за +20 баллов.';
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
    var cheesePoint = points[random(1, points.length - 2)];
    cheeseX = cheesePoint[0];
    cheeseY = cheesePoint[1];
    cheese = makeElement('span', 'object cheese', '🧀');
    position(cheese, cheeseX, cheeseY);
    mouse = makeElement('button', 'object mouse sleeping', '🐭');
    mouse.setAttribute('aria-label', 'Мышка');
    position(mouse, points[0][0], points[0][1]);
    var lastTap = 0;
    function wakeMouse() {
        if (stage !== 'sleep') return;
        mouse.classList.remove('sleeping');
        stage = 'ready';
        question.textContent = 'Проведите мышку до норки за ' + seconds + ' с. Сыр: пробел или кнопка вторым пальцем.';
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

function nearRoute(x, y) {
    for (var i = 0; i < points.length - 1; i++) {
        var a = points[i];
        var b = points[i + 1];
        var dx = b[0] - a[0];
        var dy = b[1] - a[1];
        var part = ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy);
        part = Math.max(0, Math.min(1, part));
        var distance = Math.hypot(x - a[0] - part * dx, y - a[1] - part * dy);
        if (distance <= routeWidth / 2) return true;
    }
    return false;
}

function moveMouse(event) {
    var rect = field.getBoundingClientRect();
    var x = (event.clientX - rect.left - field.clientLeft) / field.clientWidth * 100;
    var y = (event.clientY - rect.top - field.clientTop) / field.clientHeight * 100;
    var steps = Math.max(1, Math.ceil(Math.hypot(x - previousX, y - previousY) / 2));
    for (var i = 1; i <= steps; i++) {
        var testX = previousX + (x - previousX) * i / steps;
        var testY = previousY + (y - previousY) * i / steps;
        if (!nearRoute(testX, testY)) leftRoute = true;
    }
    previousX = x;
    previousY = y;
    position(mouse, Math.max(0, Math.min(100, x)), Math.max(0, Math.min(100, y)));
}

function collectCheese() {
    if (level !== 2 || stage !== 'measure' || !dragging || cheeseTaken || !cheese) return;
    if (Math.hypot(previousX - cheeseX, previousY - cheeseY) > 8) return;
    if (deadline && Date.now() >= deadline) return;
    cheeseTaken = true;
    cheese.hidden = true;
    collect.disabled = true;
    addScore(20);
    result.textContent = 'Сыр собран! +20 баллов.';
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
    if (stage !== 'answered') return;
    if (round === 5) finishLevel('Все задания выполнены.');
    else startRound();
});
testAnswer.addEventListener('click', function () {
    if (!testMode || testAnswer.hidden) return;
    clearField();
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
    dragging = false;
    var distance = Math.hypot(previousX - points[points.length - 1][0], previousY - points[points.length - 1][1]);
    mouse.disabled = true;
    answer((performance.now() - start) / 1000, !leftRoute && distance <= 6);
});
document.addEventListener('pointercancel', function (event) {
    if (!dragging || event.pointerId !== pointer) return;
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
