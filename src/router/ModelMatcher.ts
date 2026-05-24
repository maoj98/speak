import type { ModelMatchRule, MatchType } from './types';

export class ModelMatcher {
  match(model: string, rules: ModelMatchRule[]): string[] | null {
    const sortedRules = [...rules]
      .filter(rule => rule.enabled)
      .sort((a, b) => b.priority - a.priority);

    for (const rule of sortedRules) {
      if (this.matchRule(model, rule.pattern, rule.type)) {
        return [...rule.targetProviders];
      }
    }

    return null;
  }

  private matchRule(model: string, pattern: string, type: MatchType): boolean {
    switch (type) {
      case 'prefix':
        return this.matchPrefix(pattern, model);
      case 'regex':
        return this.matchRegex(pattern, model);
      case 'exact':
        return this.matchExact(pattern, model);
      default:
        return false;
    }
  }

  private matchPrefix(pattern: string, model: string): boolean {
    return model.startsWith(pattern);
  }

  private matchRegex(pattern: string, model: string): boolean {
    try {
      const regex = new RegExp(pattern);
      return regex.test(model);
    } catch (error) {
      console.warn(`无效的正则表达式: ${pattern}`, error);
      return false;
    }
  }

  private matchExact(pattern: string, model: string): boolean {
    return model === pattern;
  }
}

export const modelMatcher = new ModelMatcher();
