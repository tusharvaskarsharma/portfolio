export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface ApproachItem {
  title: string
  desc: string
}

export interface WhatIBuildItem {
  area: string
  description: string
  examples: string[]
}

export interface Database {
  public: {
    Tables: {
      admin_users: {
        Row: {
          user_id: string
          email: string | null
          created_at: string
        }
        Insert: {
          user_id: string
          email?: string | null
          created_at?: string
        }
        Update: {
          user_id?: string
          email?: string | null
          created_at?: string
        }
        Relationships: []
      }
      portfolio_profile: {
        Row: {
          id: string
          greeting: string
          role: string
          education: string
          summary: string
          philosophy: string
          location: string
          bio: string
          looking_for: string
          is_looking_for_placeholder: boolean
          avatar_url: string | null
          resume_url: string | null
          approach: ApproachItem[]
          what_i_build: WhatIBuildItem[]
          currently_exploring: string[]
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          greeting?: string
          role?: string
          education?: string
          summary?: string
          philosophy?: string
          location?: string
          bio?: string
          looking_for?: string
          is_looking_for_placeholder?: boolean
          avatar_url?: string | null
          resume_url?: string | null
          approach?: ApproachItem[]
          what_i_build?: WhatIBuildItem[]
          currently_exploring?: string[]
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          greeting?: string
          role?: string
          education?: string
          summary?: string
          philosophy?: string
          location?: string
          bio?: string
          looking_for?: string
          is_looking_for_placeholder?: boolean
          avatar_url?: string | null
          resume_url?: string | null
          approach?: ApproachItem[]
          what_i_build?: WhatIBuildItem[]
          currently_exploring?: string[]
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      projects: {
        Row: {
          id: string
          slug: string
          title: string
          tagline: string
          description: string
          tech_stack: string[]
          highlights: string[]
          github_url: string | null
          demo_url: string | null
          thumbnail_url: string | null
          is_featured: boolean
          is_published: boolean
          sort_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          slug: string
          title: string
          tagline: string
          description: string
          tech_stack?: string[]
          highlights?: string[]
          github_url?: string | null
          demo_url?: string | null
          thumbnail_url?: string | null
          is_featured?: boolean
          is_published?: boolean
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          slug?: string
          title?: string
          tagline?: string
          description?: string
          tech_stack?: string[]
          highlights?: string[]
          github_url?: string | null
          demo_url?: string | null
          thumbnail_url?: string | null
          is_featured?: boolean
          is_published?: boolean
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      achievements: {
        Row: {
          id: string
          title: string
          award: string
          event: string
          date: string
          description: string
          tags: string[]
          evidence_url: string | null
          is_published: boolean
          sort_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          title: string
          award: string
          event: string
          date: string
          description: string
          tags?: string[]
          evidence_url?: string | null
          is_published?: boolean
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          title?: string
          award?: string
          event?: string
          date?: string
          description?: string
          tags?: string[]
          evidence_url?: string | null
          is_published?: boolean
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      skills: {
        Row: {
          id: string
          name: string
          category: string
          level: string
          icon: string
          is_published: boolean
          sort_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          category: string
          level?: string
          icon?: string
          is_published?: boolean
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          category?: string
          level?: string
          icon?: string
          is_published?: boolean
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      social_links: {
        Row: {
          id: string
          label: string
          url: string
          icon: string
          is_visible: boolean
          sort_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          label: string
          url: string
          icon?: string
          is_visible?: boolean
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          label?: string
          url?: string
          icon?: string
          is_visible?: boolean
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          id: string
          key: string
          value: string
          description: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          key: string
          value: string
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          key?: string
          value?: string
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

// Convenience export types
export type DbAdminUser = Database['public']['Tables']['admin_users']['Row']
export type DbProfile = Database['public']['Tables']['portfolio_profile']['Row']
export type DbProject = Database['public']['Tables']['projects']['Row']
export type DbAchievement = Database['public']['Tables']['achievements']['Row']
export type DbSkill = Database['public']['Tables']['skills']['Row']
export type DbSocialLink = Database['public']['Tables']['social_links']['Row']
export type DbSiteSetting = Database['public']['Tables']['site_settings']['Row']
