
import { Injectable } from '@angular/core';
import {
  ProjectStatus,
  ProjectMethodology,
  ProductType,
  ProjectPriority
} from '../models/project.model';

export interface EnumOption<T = string> {
  value: T;
  label: string;
}

@Injectable({
  providedIn: 'root'
})
export class EnumUtilsService {

  /**
   * Format a string for display (e.g., "SCRUM" -> "Scrum")
   */
  private formatLabel(value: string): string {
    return value
      .toLowerCase()
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  /**
   * Get all options for ProjectStatus enum
   */
  getProjectStatusOptions(): EnumOption<ProjectStatus>[] {
    return Object.values(ProjectStatus).map(value => ({
      value,
      label: this.formatLabel(value)
    }));
  }

  /**
   * Get all options for ProjectMethodology enum
   */
  getProjectMethodologyOptions(): EnumOption<ProjectMethodology>[] {
    return Object.values(ProjectMethodology).map(value => ({
      value,
      label: this.formatLabel(value)
    }));
  }

  /**
   * Get all options for ProductType enum
   */
  getProductTypeOptions(): EnumOption<ProductType>[] {
    return Object.values(ProductType).map(value => ({
      value,
      label: this.formatLabel(value)
    }));
  }

  /**
   * Get all options for ProjectPriority enum
   */
  getProjectPriorityOptions(): EnumOption<ProjectPriority>[] {
    return Object.values(ProjectPriority).map(value => ({
      value,
      label: this.formatLabel(value)
    }));
  }

  /**
   * Get options for any enum with custom label formatter
   */
  getEnumOptions<T>(enumObj: any, formatter?: (value: string) => string): EnumOption<T>[] {
    const values = Object.values(enumObj) as T[];
    return values.map(value => {
      const stringValue = String(value);
      return {
        value,
        label: formatter ? formatter(stringValue) : this.formatLabel(stringValue)
      };
    });
  }

  /**
   * Get a specific enum option by value
   */
  getEnumOption<T>(enumObj: any, value: T): EnumOption<T> | undefined {
    const options = this.getEnumOptions<T>(enumObj);
    return options.find(opt => opt.value === value);
  }

  /**
   * Get label for a specific enum value
   */
  getEnumLabel(enumObj: any, value: any): string {
    const option = this.getEnumOption(enumObj, value);
    return option ? option.label : String(value);
  }
}