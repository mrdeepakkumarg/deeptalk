"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { PROVIDERS, getProvider } from "@/lib/providers/catalog";
import { getAdapter } from "@/lib/providers/adapters";
import { useStore } from "@/lib/store";
import { Logo, ProviderMark, MeterDots } from "@/components/shared";

const STEPS = ["Provider", "Model", "API key", "Done"];

const stepMotion = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
  transition: { duration: 0.28, ease: [0.21, 0.61, 0.35, 1] },
};

export default function OnboardingWizard() {
  const [step, setStep] = useState(0);
  const [providerId, setProviderId] = useState(null);
  const [modelId, setModelId] = useState(null);

  const provider = useMemo(() => getProvider(providerId), [providerId]);

  return (
    <div className="relative min-h-dvh overflow-hidden bg-bg">
      {/* ambient glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-48 left-1/2 h-[480px] w-[720px] -translate-x-1/2 rounded-full opacity-25 blur-3xl"
        style={{
          background:
            "radial-gradient(closest-side, rgb(124 58 237 / .8), transparent)",
        }}
      />

      <div className="relative mx-auto flex min-h-dvh max-w-3xl flex-col px-5 py-8 sm:py-12">
        {/* header */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Logo />
            <span className="text-lg font-semibold tracking-tight">DeepTalk</span>
          </div>
          <Stepper step={step} />
        </header>

        <main className="flex flex-1 flex-col justify-center py-10">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div key="s0" {...stepMotion}>
                <StepProvider
                  selected={providerId}
                  onSelect={(id) => {
                    setProviderId(id);
                    setModelId(null);
                    setStep(1);
                  }}
                />
              </motion.div>
            )}
            {step === 1 && provider && (
              <motion.div key="s1" {...stepMotion}>
                <StepModel
                  provider={provider}
                  selected={modelId}
                  onBack={() => setStep(0)}
                  onSelect={(id) => {
                    setModelId(id);
                    setStep(2);
                  }}
                />
              </motion.div>
            )}
            {step === 2 && provider && (
              <motion.div key="s2" {...stepMotion}>
                <StepApiKey
                  provider={provider}
                  onBack={() => setStep(1)}
                  onDone={() => setStep(3)}
                />
              </motion.div>
            )}
            {step === 3 && provider && (
              <motion.div key="s3" {...stepMotion}>
                <StepFinish provider={provider} modelId={modelId} />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

function Stepper({ step }) {
  return (
    <ol className="flex items-center gap-2" aria-label="Setup progress">
      {STEPS.map((label, i) => (
        <li key={label} className="flex items-center gap-2">
          <span
            className={`h-1.5 rounded-full transition-all duration-300 ${
              i === step ? "w-7 bg-accent" : i < step ? "w-3 bg-accent/50" : "w-3 bg-line"
            }`}
            title={label}
          />
        </li>
      ))}
    </ol>
  );
}

/* ------------------------- Step 1: Provider ------------------------- */

function StepProvider({ selected, onSelect }) {
  return (
    <section>
      <p className="mb-2 text-xs font-medium uppercase tracking-widest text-accent">
        Step 1 of 4
      </p>
      <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
        Choose your AI provider
      </h1>
      <p className="mt-2 max-w-md text-sm text-muted">
        DeepTalk connects to the provider with your own API key. You can switch
        providers at any time in Settings.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {PROVIDERS.map((p, i) => (
          <motion.button
            key={p.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04, duration: 0.3 }}
            onClick={() => onSelect(p.id)}
            className={`group flex items-center gap-4 rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:border-accent/50 hover:bg-card ${
              selected === p.id ? "border-accent bg-card" : "border-line bg-surface"
            }`}
          >
            <ProviderMark provider={p} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">{p.name}</span>
                <span className="rounded-lg border border-line px-2 py-1 text-xs text-muted opacity-0 transition group-hover:opacity-100">
                  Select
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs text-muted">{p.description}</p>
            </div>
          </motion.button>
        ))}
      </div>
    </section>
  );
}

/* -------------------------- Step 2: Model --------------------------- */

function StepModel({ provider, selected, onBack, onSelect }) {
  return (
    <section>
      <BackLink onClick={onBack} />
      <p className="mb-2 text-xs font-medium uppercase tracking-widest text-accent">
        Step 2 of 4
      </p>
      <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
        Pick a {provider.name} model
      </h1>
      <p className="mt-2 text-sm text-muted">
        Speed and cost indicators are relative within DeepTalk's catalog.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {provider.models.map((m, i) => (
          <motion.button
            key={m.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04, duration: 0.3 }}
            onClick={() => onSelect(m.id)}
            className={`rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:border-accent/50 hover:bg-card ${
              selected === m.id ? "border-accent bg-card" : "border-line bg-surface"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium">{m.name}</span>
              {m.reasoning && (
                <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-medium text-accent">
                  <Sparkles size={11} /> Reasoning
                </span>
              )}
            </div>
            <div className="mt-3 flex items-center gap-4 text-xs">
              <span className="text-muted">{m.context} context</span>
              <MeterDots level={m.speed} icon="speed" />
              <MeterDots level={m.cost} icon="cost" />
            </div>
          </motion.button>
        ))}
      </div>
    </section>
  );
}

/* ------------------------- Step 3: API key -------------------------- */

function StepApiKey({ provider, onBack, onDone }) {
  const saveApiKey = useStore((s) => s.saveApiKey);
  const [key, setKey] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [note, setNote] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setNote(null);
    setBusy(true);
    try {
      const adapter = getAdapter(provider.id);
      const result = await adapter.validateKey(key);
      if (!result.ok) {
        setError(result.reason);
        return;
      }
      if (result.verified === false) {
        setNote("Format looks right — the key will be verified on your first message.");
      }
      await saveApiKey(provider.id, key);
      onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-md">
      <BackLink onClick={onBack} />
      <p className="mb-2 text-xs font-medium uppercase tracking-widest text-accent">
        Step 3 of 4
      </p>
      <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
        Add your {provider.name} API key
      </h1>
      <p className="mt-2 text-sm text-muted">
        Create or copy a key from{" "}
        <a
          className="text-accent underline underline-offset-2"
          href={provider.docsUrl}
          target="_blank"
          rel="noreferrer"
        >
          your {provider.name} dashboard
        </a>
        .
      </p>

      <form onSubmit={submit} className="mt-8 space-y-4">
        <div className="relative">
          <input
            type={show ? "text" : "password"}
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder={provider.keyHint}
            autoComplete="off"
            spellCheck={false}
            className="input pr-11 font-mono text-[13px]"
            aria-label={`${provider.name} API key`}
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? "Hide key" : "Show key"}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted transition hover:bg-card hover:text-ink"
          >
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}
        {note && <p className="text-sm text-muted">{note}</p>}

        <button type="submit" className="btn-accent w-full" disabled={busy || !key.trim()}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
          {busy ? "Checking key…" : "Save and continue"}
        </button>
      </form>

      <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-line bg-surface p-4 text-xs leading-5 text-muted">
        <ShieldCheck size={18} className="mt-0.5 shrink-0 text-success" />
        <p>
          Your API key is encrypted and stored only in this browser. It never
          leaves your device except when communicating directly with{" "}
          {provider.name}.
        </p>
      </div>
    </section>
  );
}

/* -------------------------- Step 4: Finish -------------------------- */

function StepFinish({ provider, modelId }) {
  const saveSettings = useStore((s) => s.saveSettings);
  const model = provider.models.find((m) => m.id === modelId);

  async function start() {
    await saveSettings({
      onboarded: true,
      providerId: provider.id,
      modelId,
    });
  }

  return (
    <section className="mx-auto w-full max-w-md text-center">
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
        className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success/15"
      >
        <Check size={30} className="text-success" />
      </motion.div>

      <h1 className="mt-6 text-2xl sm:text-3xl font-semibold tracking-tight">
        You're all set
      </h1>

      <ul className="mx-auto mt-6 max-w-xs space-y-2 text-left text-sm">
        <li className="flex items-center gap-2.5 rounded-xl border border-line bg-surface px-4 py-3">
          <Check size={15} className="text-success" /> {provider.name} connected
        </li>
        <li className="flex items-center gap-2.5 rounded-xl border border-line bg-surface px-4 py-3">
          <Check size={15} className="text-success" /> {model?.name} selected
        </li>
      </ul>

      <button onClick={start} className="btn-accent mt-8 w-full max-w-xs">
        Start chatting <ArrowRight size={16} />
      </button>
    </section>
  );
}

function BackLink({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-ink"
    >
      <ArrowLeft size={15} /> Back
    </button>
  );
}
