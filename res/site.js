// The pages work without this file. Then nothing moves, all tabs are open, and code has one color.
"use strict";

// Objects travel along each line of the picture. The first one of a group is larger: in a video,
// it is the keyframe.
const SPEED = 60; // per second, in units of the picture
const GAP = 19;
const GROUP = 5;

for (const line of document.querySelectorAll(".line")) {
    const length = line.getTotalLength();
    // Whole groups only, so that nothing jumps when it begins again.
    const groups = Math.max(1, Math.round(length / GAP / GROUP));
    const count = groups * GROUP;
    for (let i = 0; i < count; i++) {
        const isFirst = i % GROUP === GROUP - 1;
        const [width, height] = isFirst ? [12, 17] : [8, 9];
        const object = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        object.setAttribute("class", `object ${line.dataset.track}`);
        object.setAttribute("x", -width / 2);
        object.setAttribute("y", -height / 2);
        object.setAttribute("width", width);
        object.setAttribute("height", height);
        object.setAttribute("rx", 2);
        object.style.offsetPath = `path("${line.getAttribute("d")}")`;
        object.style.setProperty("--at", (i + 0.5) / count);
        object.style.setProperty("--time", `${length / SPEED}s`);
        line.after(object);
    }
}

// In the picture of the async layer, one part after the other is exchanged, and the rest stays.
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    for (const figure of document.querySelectorAll(".plugs")) {
        const slots = ["transport", "runtime"];
        let turn = 0;
        setInterval(() => {
            const slot = slots[turn++ % slots.length];
            for (const group of figure.querySelectorAll(`[data-slot="${slot}"]`)) {
                const current = group.querySelector(".on");
                current.classList.remove("on");
                (current.nextElementSibling ?? group.firstElementChild).classList.add("on");
            }
        }, 2000);
    }

    // In the picture of the relay, the subscribers come one after the other.
    for (const figure of document.querySelectorAll(".joins")) {
        let step = 0;
        const next = () => {
            step = (step % 3) + 1;
            for (const part of figure.querySelectorAll("[data-from]")) {
                const { from, to = 3 } = part.dataset;
                part.classList.toggle("away", step < from || step > to);
            }
            for (const chip of figure.querySelectorAll("[data-step]")) {
                chip.classList.toggle("on", Number(chip.dataset.step) === step);
            }
        };
        next();
        setInterval(next, 3000);
    }
}

// Colors for code. Enough for the examples on our pages, and not for all of Rust.
const TOKENS = {
    rust: /(?<c>\/\/.*)|(?<s>"(?:[^"\\]|\\.)*")|(?<k>\b(?:async|await|continue|else|fn|for|if|let|loop|match|mut|return|use|while)\b)|(?<t>\b[A-Z]\w*)/g,
    shell: /(?<c>^#.*)|(?<s>"[^"]*")|(?<k>^(?:cargo|git|moq_\w+|openssl)\b)|(?<t>(?<=\s)--?[\w-]+)/gm,
};

for (const code of document.querySelectorAll("pre code")) {
    const text = code.textContent;
    const parts = [];
    let end = 0;
    for (const match of text.matchAll(TOKENS[code.className])) {
        const kind = Object.keys(match.groups).find((name) => match.groups[name] !== undefined);
        const span = document.createElement("span");
        span.className = kind;
        span.textContent = match[0];
        parts.push(text.slice(end, match.index), span);
        end = match.index + match[0].length;
    }
    code.replaceChildren(...parts, text.slice(end));

    const pre = code.parentElement;
    pre.tabIndex = 0;
    const block = document.createElement("div");
    block.className = "block";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "copy";
    button.textContent = "Copy";
    button.dataset.copy = text;
    pre.replaceWith(block);
    block.append(button, pre);
}

document.addEventListener("click", async (event) => {
    const button = event.target.closest(".copy");
    if (!button) return;
    try {
        await navigator.clipboard.writeText(button.dataset.copy);
        button.textContent = "Copied";
    } catch {
        button.textContent = "Failed";
    }
    setTimeout(() => (button.textContent = "Copy"), 1500);
});

// Tabs. The arrow keys go from one to the next.
for (const tabs of document.querySelectorAll(".tabs")) {
    const panels = [...tabs.querySelectorAll("[data-tab]")];
    const list = document.createElement("div");
    list.className = "tablist";
    list.setAttribute("role", "tablist");
    const buttons = panels.map((panel) => {
        const button = document.createElement("button");
        button.type = "button";
        button.id = `${panel.id}-tab`;
        button.textContent = panel.dataset.tab;
        button.setAttribute("role", "tab");
        button.setAttribute("aria-controls", panel.id);
        panel.setAttribute("role", "tabpanel");
        panel.setAttribute("aria-labelledby", button.id);
        return button;
    });
    const select = (index) => {
        panels.forEach((panel, i) => (panel.hidden = i !== index));
        buttons.forEach((button, i) => {
            button.setAttribute("aria-selected", i === index);
            button.tabIndex = i === index ? 0 : -1;
        });
    };
    buttons.forEach((button, i) => button.addEventListener("click", () => select(i)));
    list.addEventListener("keydown", (event) => {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        if (!step) return;
        const next = (buttons.indexOf(document.activeElement) + step + buttons.length) % buttons.length;
        select(next);
        buttons[next].focus();
    });
    list.append(...buttons);
    tabs.prepend(list);
    tabs.classList.add("ready");
    // A link such as moq.rs/#relay opens its tab.
    const fromHash = () => {
        const index = panels.findIndex((panel) => `#${panel.id}` === location.hash);
        if (index < 0) return false;
        select(index);
        // The browser could not go there while it was closed.
        list.scrollIntoView({ behavior: "instant" });
        return true;
    };
    if (!fromHash()) select(0);
    addEventListener("hashchange", fromHash);
}
