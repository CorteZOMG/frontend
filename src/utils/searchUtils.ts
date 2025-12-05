// Search highlighting and navigation utilities

export interface SearchResult {
  index: number;
  element: HTMLElement;
  text: string;
  highlightedText: string;
  score?: number;
}

export class SearchHighlighter {
  private searchTerm: string = '';
  private results: SearchResult[] = [];
  private currentIndex: number = -1;

  setSearchTerm(term: string) {
    this.searchTerm = term.toLowerCase();
    this.results = [];
    this.currentIndex = -1;
  }

  // Calculate similarity score between search term and text
  public calculateSimilarity(searchTerm: string, text: string): number {
    if (!searchTerm) return 0;
    
    const search = searchTerm.toLowerCase();
    const target = text.toLowerCase();
    
    // Exact match gets highest score
    if (target === search) return 100;
    
    // Starts with search term gets high score
    if (target.startsWith(search)) return 90;
    
    // Contains search term gets medium score
    if (target.includes(search)) return 70;
    
    // Fuzzy matching - check for partial matches
    let score = 0;
    const searchWords = search.split(' ');
    const targetWords = target.split(' ');
    
    for (const searchWord of searchWords) {
      for (const targetWord of targetWords) {
        if (targetWord.startsWith(searchWord)) {
          score += 30;
        } else if (targetWord.includes(searchWord)) {
          score += 20;
        } else if (searchWord.length > 2 && targetWord.includes(searchWord.substring(0, 3))) {
          score += 10;
        }
      }
    }
    
    return Math.min(score, 60); // Cap fuzzy matches at 60
  }

  highlightText(text: string, term: string): string {
    if (!term) return text;
    
    const regex = new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return text.replace(regex, '<span class="search-highlight">$1</span>');
  }

  findResults(container: HTMLElement, searchableFields: string[]): SearchResult[] {
    if (!this.searchTerm) return [];

    const results: SearchResult[] = [];
    const searchableElements = container.querySelectorAll('tbody tr');

    searchableElements.forEach((row, rowIndex) => {
      const cells = row.querySelectorAll('td');
      let bestMatch = '';
      let bestHighlighted = '';
      let bestScore = 0;

      // Calculate similarity score for each cell
      cells.forEach((cell, cellIndex) => {
        if (cellIndex < searchableFields.length) {
          const cellText = cell.textContent || '';
          const score = this.calculateSimilarity(this.searchTerm, cellText);
          
          if (score > bestScore) {
            bestScore = score;
            bestMatch = cellText;
            bestHighlighted = this.highlightText(cellText, this.searchTerm);
          }
        }
      });

      // Add all results with their similarity scores
      results.push({
        index: rowIndex,
        element: row as HTMLElement,
        text: bestMatch,
        highlightedText: bestHighlighted,
        score: bestScore
      });
    });

    // Sort by similarity score (highest first)
    results.sort((a, b) => (b as any).score - (a as any).score);

    this.results = results;
    return results;
  }

  navigateToResult(direction: 'next' | 'prev'): SearchResult | null {
    if (this.results.length === 0) return null;

    if (direction === 'next') {
      this.currentIndex = (this.currentIndex + 1) % this.results.length;
    } else {
      this.currentIndex = this.currentIndex <= 0 ? this.results.length - 1 : this.currentIndex - 1;
    }

    const result = this.results[this.currentIndex];
    this.scrollToResult(result);
    return result;
  }

  private scrollToResult(result: SearchResult) {
    // Remove previous highlights
    document.querySelectorAll('.search-highlight.current').forEach(el => {
      el.classList.remove('current');
    });

    // Add current highlight
    const cells = result.element.querySelectorAll('td');
    cells.forEach(cell => {
      const cellText = cell.textContent || '';
      if (cellText.toLowerCase().includes(this.searchTerm)) {
        cell.innerHTML = this.highlightText(cellText, this.searchTerm);
        const highlight = cell.querySelector('.search-highlight');
        if (highlight) {
          highlight.classList.add('current');
        }
      }
    });

    // Scroll to the result
    result.element.scrollIntoView({ 
      behavior: 'smooth', 
      block: 'center' 
    });
  }

  getCurrentResult(): SearchResult | null {
    if (this.currentIndex >= 0 && this.currentIndex < this.results.length) {
      return this.results[this.currentIndex];
    }
    return null;
  }

  getResultsCount(): number {
    return this.results.length;
  }

  getCurrentIndex(): number {
    return this.currentIndex + 1; // 1-based for display
  }

  clearHighlights() {
    // Remove all search highlights from the document
    document.querySelectorAll('.search-highlight').forEach(el => {
      const parent = el.parentNode;
      if (parent) {
        parent.replaceChild(document.createTextNode(el.textContent || ''), el);
        parent.normalize(); // Merge adjacent text nodes
      }
    });
    
    // Clear current highlights
    document.querySelectorAll('.search-highlight.current').forEach(el => {
      const parent = el.parentNode;
      if (parent) {
        parent.replaceChild(document.createTextNode(el.textContent || ''), el);
        parent.normalize();
      }
    });
    
    this.results = [];
    this.currentIndex = -1;
  }
}

// Range filter utilities
export interface RangeFilter {
  min?: number;
  max?: number;
}

export const parseRangeFilter = (minValue: string, maxValue: string): RangeFilter => {
  const min = minValue ? parseFloat(minValue) : undefined;
  const max = maxValue ? parseFloat(maxValue) : undefined;
  
  return {
    min: isNaN(min!) ? undefined : min,
    max: isNaN(max!) ? undefined : max
  };
};

export const isInRange = (value: number, range: RangeFilter): boolean => {
  if (range.min !== undefined && value < range.min) return false;
  if (range.max !== undefined && value > range.max) return false;
  return true;
};

// Multi-select filter utilities
export interface MultiSelectFilter {
  selected: string[];
  options: string[];
}

export const createMultiSelectFilter = (options: string[]): MultiSelectFilter => ({
  selected: [],
  options
});

export const isSelected = (filter: MultiSelectFilter, value: string): boolean => {
  return filter.selected.includes(value);
};

export const toggleSelection = (filter: MultiSelectFilter, value: string): MultiSelectFilter => {
  const selected = filter.selected.includes(value)
    ? filter.selected.filter(v => v !== value)
    : [...filter.selected, value];
  
  return { ...filter, selected };
};

export const matchesMultiSelect = (value: string, filter: MultiSelectFilter): boolean => {
  return filter.selected.length === 0 || filter.selected.includes(value);
};
