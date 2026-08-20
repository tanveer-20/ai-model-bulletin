import type { FeedPost } from '../components/KnowledgeFeed';

export interface GeneratedArticlePayload {
  author: string;
  authorRole: string;
  avatarColor: string;
  title: string;
  summary: string;
  paragraphs: string[];
  bullets: { label: string; text: string }[];
  proTip: string;
  codeSnippet?: string;
  tags: string[];
  readTime: string;
}

export type EnterpriseSource = 'Auto' | 'Google' | 'Anthropic' | 'OpenAI' | 'IBM' | 'AWS' | 'Microsoft' | 'NVIDIA';

interface SourceMeta {
  author: string;
  authorRole: string;
  avatarColor: string;
}

const SOURCES: Record<string, SourceMeta> = {
  Google: {
    author: 'Google DeepMind & Cloud AI',
    authorRole: 'Source: Google Cloud Guides',
    avatarColor: '#4285F4',
  },
  Anthropic: {
    author: 'Anthropic Research & Alignment',
    authorRole: 'Source: Anthropic Research',
    avatarColor: '#D97706',
  },
  OpenAI: {
    author: 'OpenAI Research & Systems',
    authorRole: 'Source: OpenAI Documentation',
    avatarColor: '#10A37F',
  },
  IBM: {
    author: 'IBM Cloud Learn Hub',
    authorRole: 'Source: IBM',
    avatarColor: '#0F62FE',
  },
  AWS: {
    author: 'AWS Architecture & Bedrock',
    authorRole: 'Source: AWS Documentation',
    avatarColor: '#FF9900',
  },
  Microsoft: {
    author: 'Microsoft Azure AI Systems',
    authorRole: 'Source: Microsoft Azure',
    avatarColor: '#00A4EF',
  },
  NVIDIA: {
    author: 'NVIDIA AI & Accelerated Computing',
    authorRole: 'Source: NVIDIA Developer',
    avatarColor: '#76B900',
  },
};

export function generateEnterpriseArticle(topic: string, sourcePref: EnterpriseSource = 'Auto'): FeedPost {
  const cleanTopic = topic.trim();
  const lower = cleanTopic.toLowerCase();

  // Auto-detect best source
  let selectedSourceKey: string = sourcePref;
  if (sourcePref === 'Auto') {
    if (lower.includes('constitutional') || lower.includes('claude') || lower.includes('alignment') || lower.includes('rlhf') || lower.includes('safety')) {
      selectedSourceKey = 'Anthropic';
    } else if (lower.includes('gemini') || lower.includes('transformer') || lower.includes('tpu') || lower.includes('alpha') || lower.includes('gemma')) {
      selectedSourceKey = 'Google';
    } else if (lower.includes('gpt') || lower.includes('o1') || lower.includes('o3') || lower.includes('token') || lower.includes('prompt')) {
      selectedSourceKey = 'OpenAI';
    } else if (lower.includes('gpu') || lower.includes('cuda') || lower.includes('tensor') || lower.includes('flash') || lower.includes('vram') || lower.includes('quantization')) {
      selectedSourceKey = 'NVIDIA';
    } else if (lower.includes('bedrock') || lower.includes('sagemaker') || lower.includes('cloud') || lower.includes('serverless') || lower.includes('api')) {
      selectedSourceKey = 'AWS';
    } else if (lower.includes('foundry') || lower.includes('enterprise') || lower.includes('onnx')) {
      selectedSourceKey = 'Microsoft';
    } else {
      selectedSourceKey = 'IBM';
    }
  }

  const source = SOURCES[selectedSourceKey] || SOURCES.IBM;

  // Determine tags
  const tags: string[] = [];
  if (lower.includes('rag') || lower.includes('retrieval') || lower.includes('vector') || lower.includes('embedding')) {
    tags.push('RAG');
  }
  if (lower.includes('fine-tune') || lower.includes('lora') || lower.includes('qlora') || lower.includes('dpo') || lower.includes('peft') || lower.includes('orpo')) {
    tags.push('Fine-Tuning');
  }
  if (lower.includes('agent') || lower.includes('react') || lower.includes('orchestrat') || lower.includes('langgraph') || lower.includes('tool')) {
    tags.push('Agentic');
  }
  if (lower.includes('mcp') || lower.includes('model context protocol')) {
    tags.push('MCP');
  }
  if (lower.includes('api') || lower.includes('fastapi') || lower.includes('rest') || lower.includes('oauth') || lower.includes('jwt') || lower.includes('pydantic')) {
    tags.push('FastAPI');
  }
  if (lower.includes('nlp') || lower.includes('token') || lower.includes('sentiment') || lower.includes('ner') || lower.includes('summariz')) {
    tags.push('NLP');
  }
  if (tags.length === 0 || lower.includes('model') || lower.includes('ml') || lower.includes('deep learning') || lower.includes('train')) {
    tags.push('ML');
  }

  // Capitalize title
  const formattedTitle = cleanTopic.toLowerCase().startsWith('what is') || cleanTopic.toLowerCase().startsWith('how ') || cleanTopic.toLowerCase().startsWith('understanding')
    ? cleanTopic
    : `Understanding ${cleanTopic}: Architecture & Implementation`;

  // Construct structured technical paragraphs
  const paragraphs: string[] = [
    `${cleanTopic} represents a critical milestone in modern artificial intelligence and machine learning infrastructure. As AI architectures scale to hundreds of billions of parameters, optimizing compute efficiency, algorithmic precision, and production throughput becomes the primary engineering bottleneck.`,
    `In production environments, ${cleanTopic} addresses the limitations of classical architectures by introducing structured optimization pathways. By decoupling computational bottlenecks from high-dimensional latent representation, engineering teams can achieve superior convergence speeds and significantly reduce operational inference and training latency.`,
    `When evaluating ${cleanTopic} across enterprise benchmarks, architectural trade-offs between memory footprint, accuracy metrics, and latency profiles must be systematically weighed. Utilizing standardized telemetry and continuous validation pipelines guarantees that deployments maintain strict reliability under variable production workloads.`
  ];

  // Specific bullet points based on topic keywords
  const bullets = [
    {
      label: 'Core Mechanism',
      text: `Optimizes runtime state representations and execution pipelines specifically tailored for ${cleanTopic}.`
    },
    {
      label: 'Production Scalability',
      text: 'Eliminates redundant GPU memory allocation and minimizes compute overhead during concurrent processing.'
    },
    {
      label: 'System Integration',
      text: 'Seamlessly attaches into existing foundation model pipelines, evaluation harnesses, and distributed clusters.'
    }
  ];

  // Actionable Pro Tip
  const proTip = `When implementing ${cleanTopic} in production, always profile memory allocations and token throughput before scale deployment. Leverage asynchronous batching and isolated worker pools to prevent cascading latency spikes.`;

  // Code snippet
  const codeSnippet = lower.includes('fastapi') || lower.includes('api')
    ? `# Production Implementation for ${cleanTopic}
from fastapi import FastAPI, Depends, HTTPException, status
from pydantic import BaseModel, Field

app = FastAPI(title="${cleanTopic} Service", version="1.0.0")

class RequestPayload(BaseModel):
    query: str = Field(..., min_length=1, description="Input query for processing")
    temperature: float = Field(default=0.7, ge=0.0, le=2.0)

@app.post("/v1/process")
async def execute_task(payload: RequestPayload):
    try:
        # Optimized pipeline execution for ${cleanTopic}
        result = await process_optimized(payload.query)
        return {"status": "success", "data": result}
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))`
    : `# Technical Pipeline for ${cleanTopic}
import torch
import torch.nn as nn

class OptimizedModule(nn.Module):
    def __init__(self, hidden_dim: int = 4096, num_heads: int = 32):
        super().__init__()
        self.dim = hidden_dim
        self.heads = num_heads
        # Initialize specialized components for ${cleanTopic}
        self.proj = nn.Linear(hidden_dim, hidden_dim, bias=False)
        self.norm = nn.LayerNorm(hidden_dim)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        residual = x
        x = self.norm(x)
        x = self.proj(x)
        return x + residual`;

  const newPostId = `custom-topic-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

  return {
    id: newPostId,
    author: source.author,
    authorRole: source.authorRole,
    avatarColor: source.avatarColor,
    title: formattedTitle,
    summary: `An authoritative technical deep-dive into ${cleanTopic}, breaking down core architectural principles, enterprise deployment patterns, and practical engineering trade-offs.`,
    paragraphs,
    bullets,
    proTip,
    codeSnippet,
    tags: tags.slice(0, 2),
    readTime: '4 min read'
  };
}
