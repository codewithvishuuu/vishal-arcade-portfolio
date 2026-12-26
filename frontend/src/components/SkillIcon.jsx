import { BrainCircuit, Braces, Cloud } from "lucide-react";
import {
  siCplusplus, siCss, siDocker, siEspressif, siExpress, siFastapi, siGit,
  siGithub, siGithubactions, siGooglecloud, siHtml5, siHuggingface, siJavascript,
  siKotlin, siLangchain, siLinux, siNextdotjs, siNodedotjs, siNpm, siPostgresql,
  siPwa, siPython, siPytorch, siReact, siRedis, siRust, siSqlite,
  siTailwindcss, siTensorflow, siTypescript, siVite,
} from "simple-icons";

const icons = {
  "c++": siCplusplus, css: siCss, docker: siDocker, esp32: siEspressif,
  express: siExpress, fastapi: siFastapi, git: siGit, github: siGithub,
  "github actions": siGithubactions, "google cloud": siGooglecloud,
  html: siHtml5, "hugging face": siHuggingface, javascript: siJavascript,
  kotlin: siKotlin, langchain: siLangchain, linux: siLinux,
  "next.js": siNextdotjs, node: siNodedotjs, "node.js": siNodedotjs,
  npm: siNpm, postgresql: siPostgresql, pwa: siPwa, python: siPython,
  pytorch: siPytorch, react: siReact, redis: siRedis, rust: siRust,
  sqlite: siSqlite, tailwind: siTailwindcss, tensorflow: siTensorflow,
  typescript: siTypescript, vite: siVite,
};

const genericIcons = { openai: BrainCircuit, aws: Cloud, "rest apis": Braces };

export default function SkillIcon({ name }) {
  const key = name.toLowerCase();
  const Generic = genericIcons[key];
  if (Generic) return <Generic size="1.15em" strokeWidth={2.2} aria-hidden="true" focusable="false" />;
  const icon = icons[key];
  return icon?.path ? (
    <svg width="1.15em" height="1.15em" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      <path d={icon.path} />
    </svg>
  ) : null;
}
