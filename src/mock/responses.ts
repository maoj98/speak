const openaiResponses = [
  '作为GPT-4，我擅长复杂的推理任务。让我来详细分析一下这个问题。首先，我们需要从多个角度来审视它，考虑各种可能性和边界条件。基于我的训练数据，我可以提供一个全面而深入的回答。在给出最终结论之前，我会逐步展开我的思考过程，确保每一步都清晰易懂。',
  '好的，让我来处理这个问题。根据我的理解，这里涉及到几个关键点。首先，我需要明确问题的核心是什么，然后系统性地拆解各个组成部分。OpenAI的模型在处理这类问题时有独特的优势，我会尽量给出准确、有帮助的回答。如果有任何不清楚的地方，请随时告诉我。',
  '这是一个很有意思的问题！让我从多个维度来分析。从技术角度来看，我们需要考虑架构设计、性能优化、可扩展性等因素。从业务角度来看，用户体验、成本效益、安全性也同样重要。我会综合这些因素，给出一个平衡的建议方案。',
];

const anthropicResponses = [
  '您好！我是Claude，很高兴能帮助您。让我仔细思考这个问题。我会采用一种结构化的方法，先理解问题的背景和上下文，然后分析可能的解决方案，最后给出具体的建议。在整个过程中，我会保持清晰的逻辑和深入的思考。如果您觉得有任何需要调整的地方，请随时指出。',
  '感谢您的提问。这是一个值得深入探讨的话题。让我先梳理一下问题的各个层面：技术可行性、实现难度、潜在风险、预期收益等等。Anthropic的训练让我特别擅长处理这类需要深度思考的复杂问题。我会尽可能全面地分析，并给出建设性的意见。',
  '让我们一起来解决这个问题吧。首先，我想确认我理解正确了您的需求。从您的描述来看，您希望找到一个既高效又可靠的方案。我会考虑多种替代方案，并比较它们的优缺点。在给出最终建议之前，我会详细解释我的推理过程，确保您能够理解每一步的考量。',
];

const localResponses = [
  '收到指令。作为本地部署的开源模型，我正在处理您的请求。虽然我的参数量可能不如云端模型，但我可以提供低延迟、高隐私的推理服务。让我来分析一下这个问题...根据我的知识库，以下是我能提供的信息。如果需要更深入的分析，请补充更多上下文信息。',
  '正在处理中...本地模型响应。基于您提供的输入，我尝试生成以下回答。请注意，本地模型可能在某些复杂推理任务上表现有限，但对于常规问答和代码生成任务应该足够胜任。以下是我的分析结果和建议方案。',
  '本地推理引擎启动。分析问题中...根据我的训练数据，针对这个问题有几种可能的解决路径。我会逐一列出，并标注各自的优缺点供您参考。作为本地模型，我的优势在于数据隐私保护和快速响应，适合对安全性要求较高的场景。',
];

export function generateOpenAIResponse(prompt: string): string {
  const base = openaiResponses[Math.floor(Math.random() * openaiResponses.length)];
  const personalized = addPromptReference(base, prompt);
  return addRandomDetails(personalized, 'openai');
}

export function generateAnthropicResponse(prompt: string): string {
  const base = anthropicResponses[Math.floor(Math.random() * anthropicResponses.length)];
  const personalized = addPromptReference(base, prompt);
  return addRandomDetails(personalized, 'anthropic');
}

export function generateLocalResponse(prompt: string): string {
  const base = localResponses[Math.floor(Math.random() * localResponses.length)];
  const personalized = addPromptReference(base, prompt);
  return addRandomDetails(personalized, 'local');
}

function addPromptReference(response: string, prompt: string): string {
  if (prompt.length < 50) {
    return `关于「${prompt}」这个问题，${response.charAt(0).toLowerCase() + response.slice(1)}`;
  }
  const keywords = extractKeywords(prompt);
  if (keywords.length > 0) {
    return `针对您提到的${keywords.map(k => `「${k}」`).join('、')}，${response.charAt(0).toLowerCase() + response.slice(1)}`;
  }
  return response;
}

function extractKeywords(prompt: string): string[] {
  const words = prompt.split(/[\s，。？！、；：""''（）【】\[\]()]+/).filter(w => w.length >= 2);
  return words.slice(0, 3);
}

function addRandomDetails(response: string, type: string): string {
  const details: Record<string, string[]> = {
    openai: [
      '另外，根据我的知识库，我还想补充几点值得注意的事项。首先是关于实现细节方面的考量，其次是性能优化的一些建议。',
      '我还想从可维护性的角度补充一些建议。好的代码不仅要能运行，还要易于理解和维护。采用模块化的设计、编写清晰的文档、遵循最佳实践都是很重要的。',
      '在实际应用中，我们还需要考虑监控和日志的重要性。建立完善的观测体系，可以帮助我们快速定位问题，确保系统的稳定运行。',
    ],
    anthropic: [
      '让我再深入思考一下这个问题的伦理和社会影响。在技术实现之外，我们也应该考虑可能带来的社会效应，确保技术的应用是负责任的、有益的。',
      '从安全的角度来看，我建议增加多层防护机制。安全不是一次性的工作，而是一个持续的过程。定期的安全审计、渗透测试、漏洞修补都是必不可少的。',
      '我想强调一下可访问性的重要性。好的产品应该让所有用户都能方便地使用，包括有特殊需求的用户。遵循无障碍设计标准，可以让产品触达更多用户。',
    ],
    local: [
      '如需更精确的结果，建议调整模型参数或增加推理步数。本地模型支持灵活的参数配置，可以根据具体场景进行调优。',
      '本地部署的优势在于数据不出境，特别适合处理敏感数据。如果需要更高的精度，可以考虑使用更大的模型或进行领域微调。',
      '以上回答基于基础模型生成。如果需要领域特定的专业回答，建议使用经过领域微调的专用模型版本，以获得更准确的结果。',
    ],
  };

  const extraDetails = details[type];
  if (Math.random() > 0.5 && extraDetails) {
    const detail = extraDetails[Math.floor(Math.random() * extraDetails.length)];
    return response + '\n\n' + detail;
  }
  return response;
}
