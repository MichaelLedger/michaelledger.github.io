(() => {
    const lesson = document.querySelector('.lesson');
    const grids = lesson.querySelectorAll('.sounds');
    const error = lesson.querySelector('[role="alert"]');
    const audio = new Audio();

    function play(path) {
        error.textContent = '';
        audio.src = path;
        audio.play().catch(reason => {
            // Selecting another sound can interrupt the previous play request.
            if (reason.name !== 'AbortError') error.textContent = '音频未能播放，请重试。';
        });
    }

    function addSound(grid, label, select) {
        const button = document.createElement('button');
        button.textContent = label;
        button.setAttribute('aria-pressed', 'false');
        button.onclick = () => {
            const group = lesson.id === 'kana' ? lesson : grid;
            group.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
            button.setAttribute('aria-pressed', 'true');
            select();
        };
        grid.append(button);
        return button;
    }

    if (lesson.id === 'hangul') {
        // The mobile lesson names its files in teaching order, unlike Unicode.
        const consonants = 'ㄱㄷㅂㅅㅈㄲㄸㅃㅆㅉㅋㅌㅍㅊㅎㄴㅁㅇㄹ';
        const vowels = 'ㅏㅓㅗㅜㅡㅣㅐㅔㅚㅟㅑㅕㅛㅠㅒㅖㅘㅝㅙㅞㅢ';
        const base = '../alphabet-upgrade/';
        const strokes = lesson.querySelectorAll('img');
        const replay = lesson.querySelector('#replay');
        let initial = 0;
        let vowel = 0;
        const key = () => String.fromCharCode(97 + initial);
        const pronounce = () => play(base + 'audio/' + key() + (vowel + 1) + '.mp3');

        function update() {
            const first = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'.indexOf(consonants[initial]);
            const middle = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'.indexOf(vowels[vowel]);
            // Skip the 27 final-consonant variants of each syllable.
            replay.querySelector('strong').textContent = String.fromCharCode(0xac00 + (first * 21 + middle) * 28);
            strokes[0].src = base + 'img/gif/fu/' + key() + '.gif';
            strokes[1].src = base + 'img/gif/yuan/' + (vowel + 1) + '.gif';
        }

        [consonants, vowels].forEach((letters, group) => {
            Array.from(letters).forEach((letter, index) => {
                addSound(grids[group], letter, () => {
                    if (group === 0) initial = index;
                    else vowel = index;
                    update();
                    pronounce();
                });
            });
            grids[group].firstChild.setAttribute('aria-pressed', 'true');
        });
        replay.onclick = pronounce;
        lesson.querySelector('#vowel').onclick = () => play(base + 'audio/' + (vowel + 1) + '.mp3');
        update();
        return;
    }

    // Preserve the original recording numbers, including gaps in the kana chart.
    const rows = [
        ['あいうえお', 'かきくけこ', 'さしすせそ', 'たちつてと', 'なにぬねの', 'はひふへほ',
            'まみむめも', 'や-ゆ-よ', 'らりるれろ', 'わ---を', 'ん'],
        ['がぎぐげご', 'ざじずぜぞ', 'だぢづでど', 'ばびぶべぼ', 'ぱぴぷぺぽ'],
        ['きぎ', 'しじ', 'ちぢ', 'に-', 'ひび', '-ぴ', 'み-', 'り-'].map(pair =>
            Array.from(pair).flatMap(prefix => ['ゃ', 'ゅ', 'ょ'].map(end => prefix === '-' ? '-' : prefix + end)))
    ];
    rows.forEach((group, g) => group.forEach((row, r) => {
        Array.from(row).forEach((kana, c) => {
            if (kana === '-') return;
            const button = addSound(grids[g], kana, () => play(`audio/s_${g + 1}_${r + 1}${c + 1}.mp3`));
            button.style.gridColumn = c + 1;
            const katakana = document.createElement('small');
            katakana.textContent = Array.from(kana, ch => String.fromCharCode(ch.charCodeAt(0) + 0x60)).join('');
            button.append(katakana);
        });
    }));
})();
