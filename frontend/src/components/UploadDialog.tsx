import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import clsx from "clsx";
import { ArrowRight, Check, FileText, Loader2, UploadCloud, X } from "lucide-react";
import { api, ApiError } from "../lib/api";

const contractTypes = ["服务合同", "采购合同", "开发合同", "保密协议", "劳动合同", "其他合同"];

const stages = [
  "解析文档结构与条款",
  "规则引擎扫描 22 类风险",
  "大模型语义复核与解释",
  "生成修订建议与谈判话术",
  "输出风险报告",
];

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
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [title, setTitle] = useState("");
  const [counterparty, setCounterparty] = useState("");
  const [contractType, setContractType] = useState("服务合同");
  const [samples, setSamples] = useState<Sample[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [stage, setStage] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    api.samples().then(setSamples).catch(() => setSamples([]));
    return () => {
      document.body.style.overflow = "";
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
    }
  }, [open]);

  const pickFile = (next: File | null) => {
    if (!next) return;
    const suffix = next.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "docx", "txt", "md"].includes(suffix ?? "")) {
      setError("仅支持 PDF、DOCX、TXT、Markdown 格式");
      return;
    }
    if (next.size > 20 * 1024 * 1024) {
      setError("文件不能超过 20MB");
      return;
    }
    setError("");
    setFile(next);
    if (!title) setTitle(next.name.replace(/\.[^.]+$/, ""));
  };

  const submit = async () => {
    if (!file) {
      setError("请先选择一份合同文件");
      return;
    }
    setSubmitting(true);
    setError("");
    setStage(0);
    const interval = window.setInterval(() => {
      setStage((value) => Math.min(value + 1, stages.length - 1));
    }, 560);
    const started = Date.now();

    try {
      const form = new FormData();
      form.append("file", file);
      form.append("title", title);
      form.append("counterparty", counterparty);
      form.append("contract_type", contractType);
      const contract = await api.createContract(form);
      const remaining = 2600 - (Date.now() - started);
      if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining));
      setStage(stages.length - 1);
      window.clearInterval(interval);
      await new Promise((resolve) => setTimeout(resolve, 300));
      onClose();
      navigate(`/app/contracts/${contract.id}`);
    } catch (err) {
      window.clearInterval(interval);
      setSubmitting(false);
      setStage(0);
      setError(err instanceof ApiError ? err.message : "审查失败，请稍后重试");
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
              审查一份新合同
            </h2>
            <p className="mt-1 text-[10.5px] text-slate">
              上传合同，获得条款级风险清单、修订建议与谈判话术。
            </p>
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
              <h3 className="mt-1.5 font-display text-[22px] font-semibold">正在逐条审查</h3>
              <p className="mt-1 text-[10.5px] text-slate">
                规则引擎与法律大模型并行工作，通常不到 90 秒。
              </p>

              <div className="mt-7 w-full border border-line">
                {stages.map((item, index) => (
                  <div
                    key={item}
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
                    <span className="flex-1">{item}</span>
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
                      {(file.size / 1024).toFixed(0)} KB · 点击重新选择
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex h-11 w-11 items-center justify-center border border-seal text-seal">
                      <UploadCloud size={19} />
                    </div>
                    <div className="mt-3 text-[11.5px] font-medium">
                      拖拽合同到这里，或点击选择
                    </div>
                    <div className="mt-1 font-mono text-[8px] uppercase tracking-wider text-slate">
                      PDF / DOCX / TXT · max 20MB
                    </div>
                  </>
                )}
              </div>

              <div className="mt-3 border-l-2 border-seal pl-3 text-[9px] leading-4 text-slate">
                文件仅用于本次审查，不用于模型训练；演示环境使用本地加密存储。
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
                    合同名称
                  </label>
                  <input
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="例如：恒泰 SaaS 服务采购合同"
                    className="input"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-mono text-[8px] uppercase tracking-wider text-slate">
                    相对方
                  </label>
                  <input
                    value={counterparty}
                    onChange={(event) => setCounterparty(event.target.value)}
                    placeholder="对方公司名称"
                    className="input"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-mono text-[8px] uppercase tracking-wider text-slate">
                    合同类型
                  </label>
                  <select
                    value={contractType}
                    onChange={(event) => setContractType(event.target.value)}
                    className="select"
                  >
                    {contractTypes.map((item) => (
                      <option key={item}>{item}</option>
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
                开始审查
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
