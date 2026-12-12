import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import clsx from "clsx";
import { ArrowRight, Check, FileText, Loader2, UploadCloud, X } from "lucide-react";
import { api, ApiError, streamContractEvents } from "../lib/api";
import type { AnalysisEvent } from "../lib/api";
import { useI18n } from "../lib/i18n";

const contractTypes = [
  { value: "服务合同", key: "upload.service" },
  { value: "采购合同", key: "upload.purchase" },
  { value: "开发合同", key: "upload.development" },
  { value: "保密协议", key: "upload.nda" },
  { value: "劳动合同", key: "upload.employment" },
  { value: "其他合同", key: "upload.other" },
];

const stageKeys = ["segmenting", "rules", "llm", "saving", "completed"];

interface Sample {
  key: string;
  contract_id: number;
  title: string;
  counterparty: string;
  type: string;
  risk_score: number;
  risk_level: string;
}

export function UploadDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [title, setTitle] = useState("");
  const [counterparty, setCounterparty] = useState("");
  const [contractType, setContractType] = useState("服务合同");
  const [samples, setSamples] = useState<Sample[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [stage, setStage] = useState(0);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    api.samples().then(setSamples).catch(() => setSamples([]));
    return () => {
      document.body.style.overflow = "";
      abortRef.current?.abort();
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      setFile(null);
      setTitle("");
      setCounterparty("");
      setError("");
      setSubmitting(false);
      setStage(0);
      setProgress(0);
    }
  }, [open]);

  const pickFile = (next: File | null) => {
    if (!next) return;
    const suffix = next.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "docx", "txt", "md"].includes(suffix ?? "")) {
      setError(t("upload.fileType"));
      return;
    }
    if (next.size > 20 * 1024 * 1024) {
      setError(t("upload.tooLarge"));
      return;
    }
    setError("");
    setFile(next);
    if (!title) setTitle(next.name.replace(/\.[^.]+$/, ""));
  };

  const submit = async () => {
    if (!file) {
      setError(t("upload.chooseFile"));
      return;
    }
    setSubmitting(true);
    setError("");
    setStage(0);
    setProgress(4);
    const started = Date.now();
    const controller = new AbortController();
    abortRef.current = controller;
    const terminalState: { current: AnalysisEvent | null } = { current: null };

    const handleEvent = (event: AnalysisEvent) => {
      const index = stageKeys.findIndex((key) => key === event.stage);
      if (index >= 0) setStage(index);
      setProgress(typeof event.progress === "number" ? event.progress : 0);
      if (event.status === "completed" || event.status === "failed") {
        terminalState.current = event;
      }
    };

    try {
      const form = new FormData();
      form.append("file", file);
      form.append("title", title);
      form.append("counterparty", counterparty);
      form.append("contract_type", contractType);
      const job = await api.createContractAsync(form);
      setProgress(8);

      try {
        await streamContractEvents(job.contract_id, job.job_id, handleEvent, controller.signal);
      } catch {
        // SSE 被代理缓冲/中断时，退回轮询，保证弱网现场也能完成。
        while (!terminalState.current && Date.now() - started < 120_000) {
          const state = await api.analysisJob(job.contract_id, job.job_id);
          handleEvent(state);
          if (terminalState.current) break;
          await new Promise((resolve) => setTimeout(resolve, 600));
        }
      }

      if (!terminalState.current || terminalState.current.status !== "completed") {
        throw new Error(
          terminalState.current?.error || t("upload.timeout"),
        );
      }

      const remaining = 2200 - (Date.now() - started);
      if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining));
      setStage(stageKeys.length - 1);
      setProgress(100);
      await new Promise((resolve) => setTimeout(resolve, 260));
      onClose();
      navigate(`/app/contracts/${job.contract_id}`);
    } catch (err) {
      controller.abort();
      setSubmitting(false);
      setStage(0);
      setProgress(0);
      setError(err instanceof ApiError ? err.message : t("upload.failed"));
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-ink/55 backdrop-blur-[2px]"
        onClick={submitting ? undefined : onClose}
      />
      <div className="relative w-full max-w-3xl animate-fade-up border border-ink bg-paper shadow-lift">
        <div className="flex items-start justify-between border-b border-line px-5 py-5 sm:px-7">
          <div>
            <div className="rule-label">New review / upload</div>
            <h2 className="mt-1.5 font-display text-[26px] font-semibold tracking-[-0.02em]">
              {t("upload.title")}
            </h2>
            <p className="mt-1 text-[10.5px] text-slate">{t("upload.subtitle")}</p>
          </div>
          <button
            onClick={onClose}
            disabled={submitting}
            className="p-1.5 text-slate transition hover:text-seal disabled:opacity-30"
          >
            <X size={17} />
          </button>
        </div>

        {submitting ? (
          <div className="px-5 py-12 sm:px-8">
            <div className="mx-auto flex max-w-md flex-col items-center text-center">
              <div className="relative flex h-16 w-16 items-center justify-center border border-seal">
                <span className="font-display text-[28px] font-semibold text-seal">契</span>
                <span className="absolute inset-x-0 bottom-0 h-0.5 animate-pulse bg-seal" />
              </div>
              <div className="mt-6 font-mono text-[8px] uppercase tracking-[0.2em] text-seal">
                Reviewing / please wait
              </div>
              <h3 className="mt-1.5 font-display text-[22px] font-semibold">
                {t("upload.reviewing")}
              </h3>
              <p className="mt-1 text-[10.5px] text-slate">{t("upload.reviewingNote")}</p>

              <div className="mt-6 w-full">
                <div className="flex items-center justify-between font-mono text-[8px] uppercase tracking-wider text-slate">
                  <span>Server-side progress</span>
                  <span className="text-seal">{progress}%</span>
                </div>
                <div className="mt-1.5 h-1 w-full bg-line">
                  <div
                    className="h-full bg-seal transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              <div className="mt-5 w-full border border-line">
                {stageKeys.map((key, index) => (
                  <div
                    key={key}
                    className={clsx(
                      "flex items-center gap-3 border-b border-line/70 px-3.5 py-2.5 text-left text-[10.5px] last:border-b-0",
                      index < stage
                        ? "bg-moss/[0.04] text-moss"
                        : index === stage
                          ? "bg-seal/[0.04] text-ink"
                          : "text-slate/50",
                    )}
                  >
                    <span className="flex h-4 w-4 items-center justify-center">
                      {index < stage ? (
                        <Check size={12} />
                      ) : index === stage ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : (
                        <span className="font-mono text-[8px]">0{index + 1}</span>
                      )}
                    </span>
                    <span className="flex-1">{t(`upload.stage.${key}`)}</span>
                    {index < stage && (
                      <span className="font-mono text-[7.5px] uppercase tracking-wider">done</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid sm:grid-cols-[1.1fr_0.9fr]">
            <div className="border-b border-line p-5 sm:border-b-0 sm:border-r sm:p-7">
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragging(false);
                  pickFile(event.dataTransfer.files?.[0] ?? null);
                }}
                onClick={() => inputRef.current?.click()}
                className={clsx(
                  "flex cursor-pointer flex-col items-center justify-center border border-dashed px-5 py-9 text-center transition",
                  dragging
                    ? "border-seal bg-seal/[0.05]"
                    : "border-ink/20 bg-paper-3 hover:border-seal/60 hover:bg-seal/[0.025]",
                )}
              >
                <input
                  ref={inputRef}
                  type="file"
                  accept=".pdf,.docx,.txt,.md"
                  className="hidden"
                  onChange={(event) => pickFile(event.target.files?.[0] ?? null)}
                />
                {file ? (
                  <>
                    <div className="flex h-11 w-11 items-center justify-center border border-ink bg-ink text-paper">
                      <FileText size={19} />
                    </div>
                    <div className="mt-3 max-w-full truncate text-[11.5px] font-medium">
                      {file.name}
                    </div>
                    <div className="mt-1 font-mono text-[8px] uppercase tracking-wider text-slate">
                      {(file.size / 1024).toFixed(0)} KB · {t("upload.reselect")}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex h-11 w-11 items-center justify-center border border-seal text-seal">
                      <UploadCloud size={19} />
                    </div>
                    <div className="mt-3 text-[11.5px] font-medium">
                      {t("upload.drop")}
                    </div>
                    <div className="mt-1 font-mono text-[8px] uppercase tracking-wider text-slate">
                      PDF / DOCX / TXT · max 20MB
                    </div>
                  </>
                )}
              </div>

              <div className="mt-3 border-l-2 border-seal pl-3 text-[9px] leading-4 text-slate">
                {t("upload.privacy")}
              </div>

              {samples.length > 0 && (
                <div className="mt-5">
                  <div className="rule-label">No file? Try a sample</div>
                  <div className="mt-2 divide-y divide-line/60 border-y border-line">
                    {samples.slice(0, 3).map((sample) => (
                      <button
                        key={sample.key}
                        onClick={() => {
                          onClose();
                          navigate(`/app/contracts/${sample.contract_id}`);
                        }}
                        className="flex w-full items-center gap-2.5 py-2.5 text-left transition hover:text-seal"
                      >
                        <FileText size={12} className="shrink-0 text-slate" />
                        <span className="min-w-0 flex-1 truncate text-[10px]">{sample.title}</span>
                        <span className="font-mono text-[9px] text-seal">{sample.risk_score}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-5 sm:p-7">
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block font-mono text-[8px] uppercase tracking-wider text-slate">
                    {t("upload.name")}
                  </label>
                  <input
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder={t("upload.namePlaceholder")}
                    className="input"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-mono text-[8px] uppercase tracking-wider text-slate">
                    {t("upload.counterparty")}
                  </label>
                  <input
                    value={counterparty}
                    onChange={(event) => setCounterparty(event.target.value)}
                    placeholder={t("upload.counterpartyPlaceholder")}
                    className="input"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-mono text-[8px] uppercase tracking-wider text-slate">
                    {t("upload.type")}
                  </label>
                  <select
                    value={contractType}
                    onChange={(event) => setContractType(event.target.value)}
                    className="select"
                  >
                    {contractTypes.map((item) => (
                      <option key={item.value} value={item.value}>
                        {t(item.key)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {error && (
                <div className="mt-4 border border-seal/30 bg-seal/[0.04] px-3 py-2 text-[9.5px] text-seal">
                  {error}
                </div>
              )}

              <button onClick={submit} className="btn-seal mt-6 w-full" disabled={!file}>
                {t("upload.start")}
                <ArrowRight size={13} />
              </button>
              <p className="mt-3 text-center font-mono text-[7.5px] uppercase tracking-wider text-slate">
                Not legal advice / human review recommended
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
