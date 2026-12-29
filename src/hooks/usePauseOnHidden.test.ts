import { afterEach, describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import { usePauseOnHidden } from "./usePauseOnHidden";

function setVisibility(hidden: boolean) {
  Object.defineProperty(document, "hidden", { value: hidden, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
}

afterEach(() => {
  document.documentElement.classList.remove("tab-hidden");
});

describe("usePauseOnHidden", () => {
  it("añade la clase tab-hidden al ocultar la pestaña y la quita al volver", () => {
    renderHook(() => usePauseOnHidden());
    expect(document.documentElement.classList.contains("tab-hidden")).toBe(false);

    setVisibility(true);
    expect(document.documentElement.classList.contains("tab-hidden")).toBe(true);

    setVisibility(false);
    expect(document.documentElement.classList.contains("tab-hidden")).toBe(false);
  });

  it("al desmontar quita la clase y deja de escuchar visibilitychange", () => {
    const { unmount } = renderHook(() => usePauseOnHidden());
    setVisibility(true);
    expect(document.documentElement.classList.contains("tab-hidden")).toBe(true);

    unmount();
    expect(document.documentElement.classList.contains("tab-hidden")).toBe(false);

    setVisibility(false); // ya no hay listener: la clase no debe reaparecer
    expect(document.documentElement.classList.contains("tab-hidden")).toBe(false);
  });
});
