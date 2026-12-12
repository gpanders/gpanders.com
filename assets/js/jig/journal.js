jigFigure("journal", "journal", (figure, wasm, text, output) => {
    const run = (position, risk) => JSON.parse(text(wasm.crash(1n, BigInt(position), risk)));
    const complete = run(1000000, 0);
    const trace = complete.trace
        .split("disk.fault kind=armed_crash after_ops=")[1]
        .split("disk.crash ")[0];
    const operations = Array.from(
        trace.matchAll(/disk\.(\w+) op=(\d+) (.*)/g),
        ([, kind, id, fields]) => ({
            kind,
            id,
            offset: Number(/offset=(\d+)/.exec(fields)?.[1]),
            length: Number(/len=(\d+)/.exec(fields)?.[1]),
        }),
    );
    const [play, step, cut, reset] = figure.querySelectorAll("button");
    const slider = figure.querySelector("input");
    const verdict = figure.querySelector(".verdict");
    const legend = figure.querySelector(".legend");
    const grid = figure.querySelector(".sectors");
    const size = 16;
    const sectors = Array.from({ length: Math.ceil(complete.file.length / size) }, () => {
        const cell = document.createElement("code");
        grid.append(cell);
        return cell;
    });
    let timer;
    slider.max = operations.length;
    slider.disabled = false;

    function draw(position, crashed = false) {
        slider.value = position;
        const result = run(position, crashed ? 50 : 0);
        const done = operations.slice(0, position);
        const sync = done.findLastIndex((op) => op.kind === "sync");
        const fates = new Map();
        for (const [, id, fate] of result.trace.matchAll(
            /disk\.crash_write op=(\d+) .*?result=(\w+)/g,
        )) {
            fates.set(id, fate);
        }
        const states = new Set();
        sectors.forEach((cell, i) => {
            const start = i * size;
            const last = done.findLastIndex(
                (op) => op.kind === "write" && op.length && op.offset === start,
            );
            let state = "empty";
            if (last >= 0) {
                state = last < sync ? "synced" : "pending";
                if (crashed && last > sync) {
                    state = fates.get(done[last].id) ?? "landed";
                }
            }
            states.add(state);
            cell.dataset.state = state;
            cell.title = `Sector ${i}: ${state}`;
            cell.textContent =
                (result.file ?? "")
                    .slice(start, start + size)
                    .replaceAll("\n", "⏎")
                    .replaceAll("\0", "·") || " ";
        });
        legend.replaceChildren();
        for (const state of states) {
            if (state === "empty") {
                continue;
            }
            const label = document.createElement("span");
            label.dataset.state = state;
            label.textContent = state;
            legend.append(label);
        }
        const current = done.at(-1);
        let description = "Press play to create the journal and write the first prompt.";
        if (current) {
            const sector = current.offset / size;
            const descriptions = {
                write: current.length
                    ? `Write 16 bytes to sector ${sector}. Power loss can still damage this write.`
                    : "Create the journal file.",
                read: `Read sector ${sector} before changing part of it.`,
                sync: "Sync the journal. Pending writes are now safe on disk.",
                sync_dir: "Sync the directory so the file name survives a restart.",
            };
            description =
                descriptions[current.kind] ?? "Check the session directory and journal file.";
        }
        verdict.textContent = `${result.written.length} of ${complete.written.length} prompts confirmed`;
        if (crashed) {
            const safe =
                !result.open_error &&
                result.written.every((prompt, i) => result.kept[i] === prompt);
            verdict.textContent = `${result.written.length} confirmed · ${result.kept.length} recovered`;
            description = "Power failed before Jig created the session.";
            if (result.created) {
                description = safe
                    ? "Jig reopened the journal. Every confirmed prompt survived."
                    : "Recovery failed. Check the journal for missing prompts.";
            }
            if (fates.size) {
                const counts = new Map();
                for (const fate of fates.values()) {
                    counts.set(fate, (counts.get(fate) ?? 0) + 1);
                }
                const summary = Array.from(counts, ([fate, n]) => n + " " + fate);
                description += "\nPending writes: " + summary.join(", ") + ".";
            }
        }
        output.textContent = description;
        figure.querySelector("small").textContent = `${position} / ${operations.length}`;
        cut.disabled = crashed;
        step.disabled = crashed || position === operations.length;
        if (step.disabled) {
            pause();
        }
    }
    function pause() {
        clearInterval(timer);
        timer = undefined;
        play.title = play.ariaLabel = "Play";
    }
    function advance() {
        draw(slider.valueAsNumber + 1);
    }
    play.addEventListener("click", () => {
        if (timer) {
            pause();
            return;
        }
        if (step.disabled) {
            draw(0);
        }
        play.title = play.ariaLabel = "Pause";
        timer = setInterval(advance, 350);
        advance();
    });
    step.addEventListener("click", () => {
        pause();
        advance();
    });
    cut.addEventListener("click", () => draw(slider.valueAsNumber, true));
    reset.addEventListener("click", () => {
        pause();
        draw(0);
    });
    slider.addEventListener("input", () => {
        pause();
        draw(slider.valueAsNumber);
    });
    draw(0);
});
