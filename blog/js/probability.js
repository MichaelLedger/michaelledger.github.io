// Exercise 11 approximates demand from 1,000 customers buying with probability 0.6.
function addProbabilityChart(view) {
    const figure = document.createElement("figure");
    figure.className = "stock-chart";
    figure.innerHTML = `
        <figcaption>Will the shop have enough stock?</figcaption>
        <div>Normal approximation · Mean demand 600 · Target 99.7%</div>
        <svg viewBox="0 0 600 122" aria-hidden="true">
            <path class="density" fill="none" stroke="currentColor" stroke-width="2"/>
            <path class="area" fill="currentColor" opacity=".18"/>
            <path d="M0 120H600 M300 10V120" stroke="currentColor" opacity=".4" stroke-dasharray="4 4"/>
            <path class="marker" d="M0 4V121" stroke="currentColor" stroke-width="3"/>
        </svg>
        <input type="range" id="stock" min="540" max="660" value="643">
        <label for="stock">Units in stock <span></span></label>
        <output class="chance" for="stock"></output>`;
    const slider = figure.querySelector("input");
    const mean = 600;
    const variance = 240;
    const height = x => Math.exp(-((x - mean) ** 2) / (2 * variance));
    const curve = [];
    const area = [0];
    // Integrate the bell curve one unit at a time with Simpson's rule.
    for (let x = +slider.min; x <= +slider.max; x++) {
        curve.push([5 * (x - slider.min), 120 - 110 * height(x)]);
        const interval = (height(x) + 4 * height(x + .5) + height(x + 1)) / 6;
        area.push(area.at(-1) + interval);
    }
    figure.querySelector(".density").setAttribute("d", "M" + curve.join(" L"));
    function update() {
        const index = slider.valueAsNumber - slider.min;
        const chance = .5 + (area[index] - area[mean - slider.min]) / Math.sqrt(2 * Math.PI * variance);
        figure.querySelector(".marker").setAttribute("transform", `translate(${curve[index][0]})`);
        figure.querySelector(".area").setAttribute("d", `M0 120 L${curve.slice(0, index + 1).join(" L")} V120Z`);
        figure.querySelector("label span").textContent = slider.value;
        figure.querySelector("output").value = `${(chance * 100).toFixed(2)}% chance of meeting demand`;
    }
    slider.addEventListener("input", update);
    update();
    view.after(figure);
}
