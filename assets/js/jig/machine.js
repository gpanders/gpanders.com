jigFigure("machine", "agent", (figure, wasm, text, output) => {
    const phases = figure.querySelectorAll(".path span");
    const request = [9, 15, 16];
    const steps = [
        [0, [], "Jig is waiting for your prompt."],
        [0, [1, 4], "You send a prompt. Jig starts a run."],
        [1, request, "Jig sends the prompt and available tools to the model."],
        [2, [36, 53], "The model asks to use a tool. Jig checks the request and starts the tool."],
        [2, [54, 56, 58], "Jig adds the tool result to the conversation. The first turn ends."],
        [3, request, "Jig sends the conversation back to the model with the tool result."],
        [3, [22, 58], "The model answers without requesting another tool. The second turn ends."],
        [4, [5, 8], "The run is complete. Jig is ready for your next prompt."],
    ];
    function render(index) {
        const [phase, events, description] = steps[index];
        if (index === 0) {
            wasm.reset();
        }
        for (const event of events) {
            wasm.step(event);
        }
        const { state } = JSON.parse(text(wasm.agentJson()));
        const name = Object.keys(state.running?.state ?? state)[0];
        phases.forEach((span, i) => {
            if (i === phase) {
                span.setAttribute("aria-current", "step");
            } else {
                span.removeAttribute("aria-current");
            }
        });
        output.textContent = description + "\nState: " + name;
    }
    return { count: steps.length, render };
});
