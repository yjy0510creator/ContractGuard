import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import clsx from "clsx";
import {
  ArrowRight,
  Check,
  FileText,
  Loader2,
  ScanLine,
  UploadCloud,
  X,
} from "lucide-react";
import { api, ApiError } from "../lib/api";
import { RiskBadge } from "./Badges";
import type { RiskLevel } from "../lib/types";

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
      await new Promise((resolve) => setTimeout(resolve, 350));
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
        className="absolute inset-0 bg-ink/60 backdrop-blur-sm"
        onClick={submitting ? undefined : onClose}
      />
      <div className="relative w-full max-w-3xl animate-fade-up overflow-hidden rounded-3xl border border-ink/10 bg-paper shadow-lift">
        <div className="flex items-start justify-between border-b border-ink/10 px-6 py-5 sm:px-8">
          <div>
            <div className="eyebrow">New Review</div>
            <h2 className="mt-1 font-display text-[24px] font-semibold">审查一份新合同</h2>
            <p className="mt-1 text-[12px] text-slate">
              上传合同，90 秒内获得条款级风险清单、修订建议与谈判话术。
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={submitting}
            className="rounded-full p-2 text-slate transition hover:bg-ink/5 hover:text-ink disabled:opacity-30"
          >
            <X size={18} />
          </button>
        </div>

        {submitting ? (
          <div className="px-6 py-12 sm:px-8">
            <div className="mx-auto flex max-w-md flex-col items-center text-center">
              <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl border border-gold/30 bg-gold/10">
                <ScanLine size={30} className="text-gold" />
                <div className="absolute inset-x-2 top-0 h-px animate-scan bg-gold/70 shadow-[0_0_12px_2px_rgba(198,161,91,0.5)]" />
              </div>
              <h3 className="mt-6 font-display text-xl font-semibold">正在逐条审查</h3>
              <p className="mt-1 text-[12px] text-slate">
                规则引擎与法律大模型并行工作，请稍候…
              </p>

              <div className="mt-7 w-full space-y-2.5 text-left">
                {stages.map((item, index) => (
                  <div
                    key={item}
                    className={clsx(
                      "flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-[12px] transition",
                      index < stage
                        ? "border-moss/20 bg-moss/[0.05] text-moss"
                        : index === stage
                          ? "border-gold/30 bg-gold/[0.07] text-ink"
                          : "border-ink/10 bg-white/40 text-slate/60",
                    )}
                  >
                    <span className="flex h-5 w-5 items-center justify-center">
                      {index < stage ? (
                        <Check size={14} />
                      ) : index === stage ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <span className="text-[10px]">{index + 1}</span>
                      )}
                    </span>
                    {item}
                    {index < stage && <span className="ml-auto text-[10px]">完成</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid gap-0 sm:grid-cols-[1.15fr_0.85fr]">
            <div className="border-b border-ink/10 p-6 sm:border-b-0 sm:border-r sm:p-8">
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
                  "flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition",
                  dragging
                    ? "border-gold bg-gold/[0.08]"
                    : "border-ink/15 bg-white/40 hover:border-gold/60 hover:bg-gold/[0.03]",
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
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-ink text-paper">
                      <FileText size={22} />
                    </div>
                    <div className="mt-3 max-w-full truncate text-[13px] font-medium">
                      {file.name}
                    </div>
                    <div className="mt-1 text-[11px] text-slate">
                      {(file.size / 1024).toFixed(0)} KB · 点击重新选择
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gold/15 text-[#8A6A2F]">
                      <UploadCloud size={22} />
                    </div>
                    <div className="mt-3 text-[13px] font-medium">
                      拖拽合同到这里，或点击选择
                    </div>
                    <div className="mt-1 text-[11px] text-slate">
                      支持 PDF / DOCX / TXT，最大 20MB
                    </div>
                  </>
                )}
              </div>

              <div className="mt-4 flex items-start gap-2 rounded-xl bg-ink/[0.03] px-3 py-2.5 text-[11px] leading-5 text-slate">
                <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                文件仅用于本次审查，不用于模型训练；演示环境使用本地加密存储。
              </div>

              {samples.length > 0 && (
                <div className="mt-6">
                  <div className="eyebrow">没有现成合同？</div>
                  <div className="mt-2 space-y-2">
                    {samples.slice(0, 3).map((sample) => (
                      <button
                        key={sample.key}
                        onClick={() => {
                          onClose();
                          navigate(`/app/contracts/${sample.contract_id}`);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl border border-ink/10 bg-white/50 px-3 py-2.5 text-left transition hover:border-gold/40 hover:bg-gold/[0.04]"
                      >
                        <FileText size={15} className="shrink-0 text-slate" />
                        <span className="min-w-0 flex-1 truncate text-[12px] font-medium">
                          {sample.title}
                        </span>
                        <RiskBadge
                          level={sample.risk_level as RiskLevel}
                          score={sample.risk_score}
                          className="shrink-0 scale-90"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 sm:p-8">
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-[11px] font-medium text-slate">
                    合同名称
                  </label>
                  <input
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="例如：恒泰 SaaS 服务采购合同"
                    className="w-full rounded-xl border border-ink/15 bg-white/60 px-3 py-2.5 text-[13px] outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[11px] font-medium text-slate">
                    相对方
                  </label>
                  <input
                    value={counterparty}
                    onChange={(event) => setCounterparty(event.target.value)}
                    placeholder="对方公司名称"
                    className="w-full rounded-xl border border-ink/15 bg-white/60 px-3 py-2.5 text-[13px] outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[11px] font-medium text-slate">
                    合同类型
                  </label>
                  <select
                    value={contractType}
                    onChange={(event) => setContractType(event.target.value)}
                    className="w-full rounded-xl border border-ink/15 bg-white/60 px-3 py-2.5 text-[13px] outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20"
                  >
                    {contractTypes.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </div>
              </div>

              {error && (
                <div className="mt-4 rounded-xl border border-rust/20 bg-rust/[0.06] px-3 py-2 text-[11px] text-rust">
                  {error}
                </div>
              )}

              <button
                onClick={submit}
                className="btn-primary mt-6 w-full"
                disabled={!file}
              >
                开始审查
                <ArrowRight size={15} />
              </button>
              <p className="mt-3 text-center text-[10px] leading-4 text-slate">
                提交即表示同意《数据使用说明》
                <br />
                审查结果不构成正式法律意见
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
