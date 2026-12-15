// ======================================
// THE HORLOGE
// MAIN GAME SCRIPT
// ======================================

const intro = document.getElementById("intro");
const game = document.getElementById("game");
const ending = document.getElementById("ending");

const startButton = document.getElementById("startButton");
const submitButton = document.getElementById("submitButton");
const continueButton = document.getElementById("continueButton");
const hintButton = document.getElementById("hintButton");

const stageTitle = document.getElementById("stageTitle");
const stageCounter = document.getElementById("stageCounter");

const stageDescription = document.getElementById("stageDescription");
const record = document.getElementById("record");

const answerDisplay = document.getElementById("answerDisplay");
const feedback = document.getElementById("feedback");
const hint = document.getElementById("hint");

const keypadButtons = document.querySelectorAll(".key");

let currentStage = 0;
let playerInput = "";
let completed = false;

let audioContext;
let tickInterval;
let noiseSource;
let noiseGain;

let tickingSpeed = 1000;


// ======================================
// PUZZLE DATA
// ======================================

const stages = [

    {
        title: "CLOCK A",

        answer: "0724",

        description:
            "An abandoned room was discovered beneath an old building. " +
            "Inside was a clock that appeared to have been recently disturbed.",

        record:
            "RECOVERED DOCUMENT 001\n\n" +
            "\"The caretaker described hearing seven distinct bell strikes " +
            "before the room went silent.\n\n" +
            "He then noticed twenty-four small markings engraved around " +
            "the clock's outer ring.\n\n" +
            "The caretaker refused to explain what happened afterward. " +
            "His report ended with one sentence:\n\n" +
            "IT WAS NEVER SUPPOSED TO BE HERE.\"",

        hint:
            "The first number comes from the bell strikes. " +
            "The second comes from the markings around the clock."
    },

    {
        title: "CLOCK B",

        answer: "1147",

        description:
            "The second clock was found inside an old observation room. " +
            "Its surroundings were completely undisturbed.",

        record:
            "RECOVERED DOCUMENT 002\n\n" +
            "\"The recording contained a series of eleven chimes.\n\n" +
            "Following the chimes, the investigator discovered a notebook " +
            "containing forty-seven handwritten marks.\n\n" +
            "Every page contained the same sentence:\n\n" +
            "WE HAVE BEEN EXPECTING YOU.\n\n" +
            "The investigator was never seen again.\"",

        hint:
            "Count the chimes first. Then examine the number of handwritten marks."
    },

    {
        title: "CLOCK C",

        answer: "0416",

        description:
            "The third clock was discovered in a room with no windows. " +
            "A recording was recovered nearby.",

        record:
            "RECOVERED DOCUMENT 003\n\n" +
            "\"The audio recording began with four loud knocks.\n\n" +
            "Afterward, sixteen seconds of silence were recorded.\n\n" +
            "A voice then whispered:\n\n" +
            "YOU ARE LISTENING TO SOMETHING THAT CANNOT HEAR YOU.\n\n" +
            "The recording ended unexpectedly.\"",

        hint:
            "The first number is hidden in the knocks. " +
            "The second is hidden in the duration of the silence."
    },

    {
        title: "THE OBSERVATION",

        answer: "0312",

        description:
            "A fourth clock was found in a room containing several damaged recordings.",

        record:
            "RECOVERED DOCUMENT 004\n\n" +
            "\"Three separate recordings were recovered.\n\n" +
            "Each recording contained a single minute of audio.\n\n" +
            "However, only twelve seconds of each minute contained " +
            "the sound of a ticking clock.\n\n" +
            "The remaining audio was completely silent.\n\n" +
            "A final message was discovered:\n\n" +
            "THE MORE YOU LISTEN, THE LESS YOU UNDERSTAND.\"",

        hint:
            "The hour comes from the number of recordings. " +
            "The minutes come from the total seconds of ticking in each recording."
    },

    {
        title: "THE FINAL CLOCK",

        answer: "0641",

        description:
            "The final room is completely silent. " +
            "Something has been left waiting for you.",

        record:
            "FINAL RECOVERED DOCUMENT\n\n" +
            "\"The last recording contains six distinct knocks.\n\n" +
            "A second sound follows. Forty-one seconds of uninterrupted ticking.\n\n" +
            "Afterward, the recording stops.\n\n" +
            "No further observations are required.\n\n" +
            "THE END IS ALREADY HERE.\"",

        hint:
            "The first number is the number of knocks. " +
            "The second is the duration of the ticking."
    }

];


// ======================================
// AUDIO SYSTEM
// ======================================

function initializeAudio() {

    if (audioContext) return;

    audioContext = new (
        window.AudioContext ||
        window.webkitAudioContext
    )();

    // WHITE NOISE

    const bufferSize = audioContext.sampleRate * 2;

    const buffer = audioContext.createBuffer(
        1,
        bufferSize,
        audioContext.sampleRate
    );

    const output = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
    }

    noiseSource = audioContext.createBufferSource();

    noiseSource.buffer = buffer;
    noiseSource.loop = true;

    noiseGain = audioContext.createGain();

    noiseGain.gain.value = 0.035;

    noiseSource.connect(noiseGain);
    noiseGain.connect(audioContext.destination);

    noiseSource.start();

    startTicking();
}


// ======================================
// CLOCK SOUND
// ======================================

function playTick() {

    if (!audioContext) return;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "square";
    oscillator.frequency.value = 850;

    gain.gain.setValueAtTime(
        0.0001,
        audioContext.currentTime
    );

    gain.gain.exponentialRampToValueAtTime(
        0.07,
        audioContext.currentTime + 0.01
    );

    gain.gain.exponentialRampToValueAtTime(
        0.0001,
        audioContext.currentTime + 0.07
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();

    oscillator.stop(audioContext.currentTime + 0.08);
}


function startTicking() {

    stopTicking();

    tickInterval = setInterval(() => {
        playTick();
    }, tickingSpeed);

}


function stopTicking() {

    if (tickInterval) {

        clearInterval(tickInterval);
        tickInterval = null;

    }

}


// ======================================
// SCREEN MANAGEMENT
// ======================================

function showScreen(screen) {

    intro.classList.remove("active");
    game.classList.remove("active");
    ending.classList.remove("active");

    screen.classList.add("active");

}


// ======================================
// START GAME
// ======================================

startButton.addEventListener("click", async () => {

    initializeAudio();

    if (audioContext.state === "suspended") {
        await audioContext.resume();
    }

    currentStage = 0;

    completed = false;

    showScreen(game);

    loadStage();

});


// ======================================
// LOAD PUZZLE
// ======================================

function loadStage() {

    const stage = stages[currentStage];

    playerInput = "";

    completed = false;

    stageTitle.textContent = stage.title;

    stageCounter.textContent =
        `STAGE 0${currentStage + 1} / 05`;

    stageDescription.textContent =
        stage.description;

    record.textContent =
        stage.record;

    feedback.textContent = "";

    hint.textContent = "";

    answerDisplay.textContent = "--:--";

    continueButton.classList.add("hidden");

    hintButton.classList.remove("hidden");

    submitButton.disabled = false;

    keypadButtons.forEach(button => {
        button.disabled = false;
    });

    tickingSpeed = currentStage === 4 ? 650 : 1000;

    startTicking();

}


// ======================================
// KEYPAD SYSTEM
// ======================================

function updateDisplay() {

    let display = playerInput;

    if (display.length === 0) {
        answerDisplay.textContent = "--:--";
        return;
    }

    if (display.length <= 2) {

        answerDisplay.textContent =
            display.padEnd(2, "-") + ":--";

    } else {

        answerDisplay.textContent =
            display.slice(0, 2) + ":" +
            display.slice(2).padEnd(2, "-");

    }

}


function pressKey(key) {

    if (completed) return;

    if (key === "clear") {

        playerInput = "";

    } else if (key === "delete") {

        playerInput = playerInput.slice(0, -1);

    } else {

        if (playerInput.length >= 4) return;

        playerInput += key;

    }

    updateDisplay();

}


// Physical keypad buttons

keypadButtons.forEach(button => {

    button.addEventListener("click", () => {

        pressKey(button.dataset.key);

    });

});


// ======================================
// KEYBOARD SUPPORT
// ======================================

document.addEventListener("keydown", event => {

    if (!game.classList.contains("active")) return;

    if (event.key >= "0" && event.key <= "9") {

        pressKey(event.key);

    }

    if (event.key === "Backspace") {

        pressKey("delete");

    }

    if (event.key === "Escape") {

        pressKey("clear");

    }

    if (event.key === "Enter") {

        checkAnswer();

    }

});


// ======================================
// ANSWER VALIDATION
// ======================================

function checkAnswer() {

    if (completed) return;

    if (playerInput.length !== 4) {

        feedback.textContent =
            "INCOMPLETE ENTRY. FOUR DIGITS REQUIRED.";

        return;

    }

    const stage = stages[currentStage];

    if (playerInput === stage.answer) {

        completed = true;

        feedback.textContent =
            "OBSERVATION ACCEPTED.";

        feedback.style.color = "#aaa";

        submitButton.disabled = true;

        keypadButtons.forEach(button => {
            button.disabled = true;
        });

        hintButton.classList.add("hidden");

        if (currentStage === stages.length - 1) {

            setTimeout(() => {
                completePuzzle();
            }, 2500);

        } else {

            continueButton.classList.remove("hidden");

        }

    } else {

        feedback.textContent =
            "INCORRECT. THE OBSERVATION DOES NOT MATCH.";

        feedback.style.color = "#777";

        playerInput = "";

        updateDisplay();

    }

}


submitButton.addEventListener("click", checkAnswer);


// ======================================
// HINT SYSTEM
// ======================================

hintButton.addEventListener("click", () => {

    if (completed) return;

    hint.textContent =
        stages[currentStage].hint;

});


// ======================================
// NEXT STAGE
// ======================================

continueButton.addEventListener("click", () => {

    if (!completed) return;

    currentStage++;

    loadStage();

});


// ======================================
// PUZZLE COMPLETION
// ======================================

function completePuzzle() {

    stopTicking();

    if (noiseGain) {

        noiseGain.gain.setTargetAtTime(
            0,
            audioContext.currentTime,
            0.5
        );

    }

    showScreen(ending);

    document.body.style.background = "#000";

}


// ======================================
// END OF THE HORLOGE
// ======================================
