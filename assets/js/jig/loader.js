window.jigFigure = function (name, file, mount) {
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach(async ({ target, isIntersecting }) => {
                if (!isIntersecting) {
                    return;
                }
                observer.unobserve(target);
                const output = target.querySelector("output");
                try {
                    const { instance } = await WebAssembly.instantiateStreaming(
                        fetch("/jig/" + file + ".wasm"),
                    );
                    const wasm = instance.exports;
                    const decoder = new TextDecoder();
                    const text = (length) =>
                        decoder.decode(
                            new Uint8Array(wasm.memory.buffer, wasm.outputPtr(), length),
                        );
                    const steps = mount(target, wasm, text, output);
                    if (steps) {
                        playback(target, steps.count, steps.render);
                    }
                    target.querySelector("fieldset").disabled = false;
                } catch (error) {
                    output.textContent = "Could not load the interactive figure.";
                    console.error(error);
                }
            });
        },
        { rootMargin: "300px" },
    );
    document
        .querySelectorAll('[data-jig="' + name + '"]')
        .forEach((figure) => observer.observe(figure));
};

function playback(figure, count, render) {
    const [play, step, reset] = figure.querySelectorAll("button");
    const counter = figure.querySelector("small");
    let index = 0;
    let timer;
    function pause() {
        clearInterval(timer);
        timer = undefined;
        play.title = play.ariaLabel = "Play";
    }
    function show(position) {
        index = position;
        render(index);
        counter.textContent = `${index + 1} / ${count}`;
        step.disabled = index === count - 1;
        if (step.disabled) {
            pause();
        }
    }
    play.addEventListener("click", () => {
        if (timer) {
            pause();
            return;
        }
        if (step.disabled) {
            show(0);
        }
        play.title = play.ariaLabel = "Pause";
        timer = setInterval(() => show(index + 1), 2800);
        show(index + 1);
    });
    step.addEventListener("click", () => {
        pause();
        show(index + 1);
    });
    reset.addEventListener("click", () => {
        pause();
        show(0);
    });
    show(0);
}
