import { estimateBottles } from "./oilPacking";

const tool = document.querySelector<HTMLElement>("[data-guide-tool]");
if (tool) {
  const ar = tool.closest("[lang]")?.getAttribute("lang") === "ar";
  const link = tool.querySelector<HTMLAnchorElement>("[data-guide-wa]")!;
  const destination = new URL(link.href);
  const litres = tool.querySelector<HTMLInputElement>("[data-litres]");
  const bottle = tool.querySelector<HTMLSelectElement>("[data-bottle]");
  const estimate = tool.querySelector<HTMLOutputElement>("output");
  const update = () => {
    const lines = [tool.dataset.msg!];
    if (litres && bottle && estimate) {
      const price = Number(bottle.selectedOptions[0].dataset.price);
      const calc = estimateBottles(litres.value, price);
      lines.push(bottle.value + " · AED " + price + " / 4 L");
      estimate.hidden = !litres.value.trim();
      litres.setAttribute("aria-invalid", String(!estimate.hidden && !calc));
      if (calc) {
        const total = ar
          ? calc.count + " × ٤ لترات · " + calc.amount + " درهم للزيت فقط"
          : calc.count + " × 4 L · AED " + calc.amount + " for oil only";
        estimate.textContent =
          total +
          "\n" +
          (ar ? "المتبقي " + calc.spare + " لتر" : calc.spare + " L left over");
        lines.push(
          (ar ? "الكمية المطلوبة " : "Oil required ") + calc.litres + " L",
          total,
        );
      } else {
        estimate.textContent = estimate.hidden
          ? ""
          : ar
            ? "أدخل كمية أكبر من صفر وحتى ٣٠ لتراً، بحد أقصى ٣ منازل عشرية."
            : "Enter a quantity above 0 and up to 30 L, with up to three decimal places.";
      }
    } else {
      for (const select of tool.querySelectorAll("select")) {
        if (select.value) lines.push(select.value);
      }
    }
    destination.searchParams.set("text", lines.join("\n"));
    link.href = destination.href;
  };
  tool.addEventListener("input", update);
  tool.addEventListener("change", update);
  update();
}
