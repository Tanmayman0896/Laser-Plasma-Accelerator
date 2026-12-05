"use client";

import { useRef, useState } from "react";
import { CONTACT_EMAIL } from "@/lib/site";
import { useWebGL } from "@/lib/useWebGL";
import type { CrystalHandle } from "@/webgl/crystal";

const TOPICS = ["Research collaboration", "Industry partnership", "Hosting a pilot", "Investment", "Press or other"];

export function Contact() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [note, setNote] = useState("Opens your email app with the message filled in.");
  useWebGL<CrystalHandle>(canvas, () => import("@/webgl/crystal").then((m) => m.mountCrystal));

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.checkValidity()) {
      form.reportValidity();
      setNote("Please add your name, a valid email and a short message.");
      return;
    }
    const d = new FormData(form);
    const get = (k: string) => String(d.get(k) ?? "").trim();
    const subject = `${get("topic")}: ${get("org") || get("name")}`;
    const body = `${get("msg")}\n\n${get("name")}${get("org") ? `, ${get("org")}` : ""}\n${get("email")}`;
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setNote("Your email app should now be open. If not, write to " + CONTACT_EMAIL + ".");
  };

  return (
    <section
      id="contact"
      data-theme="dark"
      data-nav="contact"
      className="theme-dark contact-bg relative overflow-hidden pb-24 pt-28 md:pt-36"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[92svh] min-h-[560px] opacity-35 md:left-auto md:w-[62%] md:opacity-100">
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      </div>

      <div className="wrap relative">
        <p className="idx rv !text-white/70">( 03 ) &nbsp;Contact</p>
        <h2 className="giant rv">
          Let&rsquo;s
          <br />
          collaborate
        </h2>

        <div className="mt-[14svh] grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <div className="rv">
            <p className="max-w-[30rem] text-xl leading-relaxed text-white/85 md:text-2xl">
              We are looking for partners who want to help turn a physics result into a treatment technology, and who
              value straight answers about what is proven.
            </p>
            <ul className="mt-10 space-y-6">
              <li className="border-t border-white/25 pt-4">
                <b className="font-serif text-3xl font-normal italic">Research collaborations</b>
                <span className="mt-1 block text-white/70">
                  Laser and plasma physics, dosimetry, microbiology, radiation chemistry
                </span>
              </li>
              <li className="border-t border-white/25 pt-4">
                <b className="font-serif text-3xl font-normal italic">Industry partnerships</b>
                <span className="mt-1 block text-white/70">
                  Healthcare networks, waste operators, pharmaceutical manufacturers, pilot sites
                </span>
              </li>
            </ul>
          </div>

          <form onSubmit={submit} noValidate className="glass rv grid gap-x-6 gap-y-6 rounded-3xl p-6 sm:grid-cols-2 md:p-9">
            <label className="block">
              <span className="mono !text-white/65">Name</span>
              <input name="name" autoComplete="name" required className="field" />
            </label>
            <label className="block">
              <span className="mono !text-white/65">Organisation</span>
              <input name="org" autoComplete="organization" className="field" />
            </label>
            <label className="block">
              <span className="mono !text-white/65">Email</span>
              <input name="email" type="email" autoComplete="email" required className="field" />
            </label>
            <label className="block">
              <span className="mono !text-white/65">I&apos;m interested in</span>
              <select name="topic" className="field">
                {TOPICS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label className="block sm:col-span-2">
              <span className="mono !text-white/65">Message</span>
              <textarea name="msg" rows={3} required className="field resize-none" />
            </label>
            <div className="flex flex-wrap items-center justify-between gap-4 sm:col-span-2">
              <p role="status" className="max-w-[22rem] text-sm text-white/65">
                {note}
              </p>
              <button type="submit" className="btn btn-solid">
                Start a conversation <span aria-hidden="true">→</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
