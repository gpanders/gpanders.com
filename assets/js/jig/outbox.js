jigFigure("outbox", "outbox", (figure, wasm, text, output) => {
    const [sender, queue, app, pending, received] = figure.querySelectorAll("span");
    const [play, reset] = figure.querySelectorAll("button");
    const speed = figure.querySelector("select");
    const fill = figure.querySelector(".queue-fill");
    let running = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    let visible = false;
    let writer, reader;
    let history = "";
    let updates = 0;

    function describe(message) {
        if (output.textContent !== message) {
            output.textContent = message;
        }
    }

    function show(view) {
        sender.textContent = `${updates} updates`;
        queue.textContent = `${view.bytes}/${view.limit} B`;
        fill.style.width = `${(100 * view.bytes) / view.limit}%`;
        pending.textContent = view.queue.map((entry) => entry.text || entry.tag).join("") || "—";
        pending.scrollLeft = pending.scrollWidth;
        received.textContent = history || "—";
        received.scrollLeft = received.scrollWidth;
        if (view.stale) {
            describe(
                "The outbox hit its limit. Jig keeps writing but skips partial updates until the app can resync.",
            );
        }
    }

    function put() {
        updates++;
        show(JSON.parse(text(wasm.put(0, 1))));
    }

    function read() {
        const view = JSON.parse(text(wasm.read()));
        if (view.news.includes("stale")) {
            show(JSON.parse(text(wasm.put(6, 1))));
            describe("The app missed some text. Jig queued a resync signal for the next read.");
            return;
        }
        for (const entry of view.sent) {
            if (entry.tag === "resync") {
                history = "↻ Resync · ";
                describe(
                    "The app received the resync signal. Jig can now replay the conversation.",
                );
            } else {
                history = (history + entry.text).slice(-120);
                describe(
                    "The app takes the queued words in one batch. Jig starts filling the outbox again.",
                );
            }
        }
        show(view);
    }

    function scheduleReader() {
        clearInterval(reader);
        const delay = Number(speed.value);
        app.textContent = delay ? `Every ${delay / 1000}s` : "Paused";
        if (visible && delay) {
            reader = setInterval(read, delay);
        }
    }

    function scheduleWriter() {
        clearInterval(writer);
        play.ariaLabel = running ? "Pause" : "Play";
        play.title = running ? "Pause Jig" : "Resume Jig";
        if (visible && running) {
            writer = setInterval(put, 150);
        }
    }

    function start() {
        history = "";
        updates = 0;
        show(JSON.parse(text(wasm.reset(128))));
        describe(
            "Jig adds a word every 150 milliseconds. The reader takes all the words waiting in the outbox.",
        );
        scheduleWriter();
        scheduleReader();
    }

    play.addEventListener("click", () => {
        running = !running;
        scheduleWriter();
    });
    speed.addEventListener("change", scheduleReader);
    reset.addEventListener("click", start);
    start();
    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        scheduleWriter();
        scheduleReader();
    }).observe(figure);
});
