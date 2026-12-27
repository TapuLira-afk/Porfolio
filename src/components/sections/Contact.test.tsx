import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

import Contact from "./Contact";
import { profile } from "../../data/profile";

afterEach(() => cleanup());

describe("Contact", () => {
  it("muestra el GIF junto a «¿Hablamos?» y el correo — sin bocadillo", () => {
    render(<Contact />);
    const sec = document.querySelector("#contacto");
    expect(sec).toBeTruthy();
    expect(sec?.querySelector(".contact-gif")).toBeTruthy();
    expect(sec?.querySelector(".contact-body")).toBeTruthy();
    expect(screen.getByText("¿Hablamos?")).toBeTruthy();
    expect(sec?.querySelector(".bubble")).toBeNull(); // el bocadillo (SVG y sprite) se rechazó
    expect(sec?.querySelector(`a[href="mailto:${profile.email}"]`)).toBeTruthy();
  });

  it("no incluye GitHub ni GitLab: esos enlaces viven en la navbar y el footer", () => {
    render(<Contact />);
    const sec = document.querySelector("#contacto");
    const hrefs = [...(sec?.querySelectorAll("a") ?? [])].map((a) => a.getAttribute("href") ?? "");
    expect(hrefs.filter((h) => /github\.com|gitlab\.com/i.test(h))).toEqual([]);
    expect(hrefs).toEqual([`mailto:${profile.email}`]);
  });
});
