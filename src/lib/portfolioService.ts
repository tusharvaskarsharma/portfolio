import { supabase, isSupabaseConfigured } from './supabase'
import type { Database } from '../types/database'
import {
  ABOUT_DATA,
  PROJECTS_DATA,
  ACHIEVEMENTS_DATA,
  SKILLS_DATA,
  CONTACT_DATA,
  type Project,
  type Achievement,
  type SkillCategory,
  type AboutMeData,
  type ContactInfo,
} from '../data/portfolio'

export type DbProfile = Database['public']['Tables']['portfolio_profile']['Row']
export type DbProject = Database['public']['Tables']['projects']['Row']
export type DbAchievement = Database['public']['Tables']['achievements']['Row']
export type DbSkill = Database['public']['Tables']['skills']['Row']
export type DbSocialLink = Database['public']['Tables']['social_links']['Row']
export type DbSiteSetting = Database['public']['Tables']['site_settings']['Row']

export interface PortfolioDataBundle {
  about: AboutMeData
  projects: Project[]
  achievements: Achievement[]
  skills: SkillCategory[]
  contact: ContactInfo
  siteSettings: Record<string, string>
  source: 'database' | 'fallback'
}

export type PublicPortfolioData = PortfolioDataBundle

/* ------------------------------------------------------------------ */
/*  Public Visitor Data Fetcher (with instant graceful fallback)      */
/* ------------------------------------------------------------------ */

export async function fetchPublicPortfolioData(): Promise<PortfolioDataBundle> {
  const fallbackBundle: PortfolioDataBundle = {
    about: ABOUT_DATA,
    projects: PROJECTS_DATA,
    achievements: ACHIEVEMENTS_DATA,
    skills: SKILLS_DATA,
    contact: CONTACT_DATA,
    siteSettings: {
      site_title: 'YOUR NAME.',
      site_eyebrow: 'A WORLD BUILT BY',
      brand_mark: 'V',
      world_label: 'THE FLOATING ISLAND',
      contact_email: 'your.name@example.com',
    },
    source: 'fallback',
  }

  if (!isSupabaseConfigured() || !supabase) {
    return fallbackBundle
  }

  try {
    const [profileRes, projectsRes, achievementsRes, skillsRes, socialRes, settingsRes] =
      await Promise.all([
        supabase.from('portfolio_profile').select('*').limit(1).maybeSingle(),
        supabase.from('projects').select('*').eq('is_published', true).order('sort_order', { ascending: true }),
        supabase.from('achievements').select('*').eq('is_published', true).order('sort_order', { ascending: true }),
        supabase.from('skills').select('*').eq('is_published', true).order('sort_order', { ascending: true }),
        supabase.from('social_links').select('*').eq('is_visible', true).order('sort_order', { ascending: true }),
        supabase.from('site_settings').select('*'),
      ])

    // 1. Map Site Settings
    const settingsMap: Record<string, string> = { ...fallbackBundle.siteSettings }
    if (settingsRes.data && settingsRes.data.length > 0) {
      settingsRes.data.forEach((s) => {
        settingsMap[s.key] = s.value
      })
    }

    // 2. Map Profile (About Me)
    let aboutData: AboutMeData = fallbackBundle.about
    if (profileRes.data) {
      const p = profileRes.data
      aboutData = {
        introduction: {
          greeting: p.greeting || fallbackBundle.about.introduction.greeting,
          role: p.role || fallbackBundle.about.introduction.role,
          education: p.education || fallbackBundle.about.introduction.education,
          summary: p.summary || fallbackBundle.about.introduction.summary,
        },
        journey: {
          title: 'My Developer Journey',
          philosophy: p.philosophy || fallbackBundle.about.journey.philosophy,
          approach: Array.isArray(p.approach) && p.approach.length > 0 ? p.approach : fallbackBundle.about.journey.approach,
        },
        whatIBuild:
          Array.isArray(p.what_i_build) && p.what_i_build.length > 0 ? p.what_i_build : fallbackBundle.about.whatIBuild,
        achievementsSummary: fallbackBundle.about.achievementsSummary,
        currentlyExploring:
          Array.isArray(p.currently_exploring) && p.currently_exploring.length > 0
            ? p.currently_exploring
            : fallbackBundle.about.currentlyExploring,
        lookingFor: {
          statement: p.looking_for || fallbackBundle.about.lookingFor.statement,
          isPlaceholder: p.is_looking_for_placeholder ?? fallbackBundle.about.lookingFor.isPlaceholder,
        },
        personalLinks: socialRes.data && socialRes.data.length > 0
          ? socialRes.data.map((l) => ({
              label: l.label,
              url: l.url,
              icon: l.icon || '🔗',
            }))
          : fallbackBundle.about.personalLinks,
      }
    }

    // 3. Map Projects
    const projectsList: Project[] =
      projectsRes.data && projectsRes.data.length > 0
        ? projectsRes.data.map((proj) => ({
            id: proj.slug || proj.id,
            title: proj.title,
            tagline: proj.tagline,
            description: proj.description,
            techStack: proj.tech_stack || [],
            highlights: proj.highlights || [],
            githubUrl: proj.github_url || undefined,
            demoUrl: proj.demo_url || undefined,
            isPlaceholderLink: !proj.github_url && !proj.demo_url,
          }))
        : fallbackBundle.projects

    // 4. Map Achievements
    const achievementsList: Achievement[] =
      achievementsRes.data && achievementsRes.data.length > 0
        ? achievementsRes.data.map((ach) => ({
            id: ach.id,
            title: ach.title,
            award: ach.award,
            event: ach.event,
            date: ach.date,
            description: ach.description,
            tags: ach.tags || [],
          }))
        : fallbackBundle.achievements

    // 5. Map Skills (Grouped by Category)
    let skillsList: SkillCategory[] = fallbackBundle.skills
    if (skillsRes.data && skillsRes.data.length > 0) {
      const categoryMap = new Map<string, { icon: string; skills: { name: string; level?: 'Core' | 'Proficient' | 'Familiar' }[] }>()
      skillsRes.data.forEach((s) => {
        if (!categoryMap.has(s.category)) {
          categoryMap.set(s.category, { icon: s.icon || '✦', skills: [] })
        }
        categoryMap.get(s.category)!.skills.push({
          name: s.name,
          level: (s.level as 'Core' | 'Proficient' | 'Familiar') || 'Proficient',
        })
      })

      skillsList = Array.from(categoryMap.entries()).map(([cat, data]) => ({
        category: cat,
        icon: data.icon,
        skills: data.skills,
      }))
    }

    // 6. Map Contact Information
    const contactData: ContactInfo = {
      name: profileRes.data?.role || fallbackBundle.contact.name,
      title: profileRes.data?.role || fallbackBundle.contact.title,
      location: profileRes.data?.location || fallbackBundle.contact.location,
      bio: profileRes.data?.bio || fallbackBundle.contact.bio,
      emailPlaceholder: settingsMap.contact_email || fallbackBundle.contact.emailPlaceholder,
      githubUrl: socialRes.data?.find((l) => l.label.toLowerCase().includes('github'))?.url,
      linkedinUrl: socialRes.data?.find((l) => l.label.toLowerCase().includes('linkedin'))?.url,
      resumeUrl: profileRes.data?.resume_url || undefined,
      isPlaceholder: !settingsMap.contact_email || settingsMap.contact_email === 'your.name@example.com',
    }

    return {
      about: aboutData,
      projects: projectsList,
      achievements: achievementsList,
      skills: skillsList,
      contact: contactData,
      siteSettings: settingsMap,
      source: 'database',
    }
  } catch (err) {
    console.warn('Failed to load portfolio from Supabase; serving fallback content:', err)
    return fallbackBundle
  }
}

/* ------------------------------------------------------------------ */
/*  Admin CMS Data Access Functions                                   */
/* ------------------------------------------------------------------ */

// --- Profile & About Me ---
export async function getAdminProfile(): Promise<DbProfile | null> {
  if (!supabase) return null
  const { data, error } = await supabase.from('portfolio_profile').select('*').limit(1).maybeSingle()
  if (error) throw error
  return data
}

export async function updateAdminProfile(id: string, updates: Partial<DbProfile>): Promise<DbProfile> {
  if (!supabase) throw new Error('Supabase client not initialized')
  const { data, error } = await supabase
    .from('portfolio_profile')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

// --- Projects ---
export async function getAdminProjects(): Promise<DbProject[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}

export async function createAdminProject(project: Database['public']['Tables']['projects']['Insert']): Promise<DbProject> {
  if (!supabase) throw new Error('Supabase client not initialized')
  const { data, error } = await supabase.from('projects').insert(project).select().single()
  if (error) throw error
  return data
}

export async function updateAdminProject(id: string, updates: Partial<DbProject>): Promise<DbProject> {
  if (!supabase) throw new Error('Supabase client not initialized')
  const { data, error } = await supabase.from('projects').update(updates).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function deleteAdminProject(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase client not initialized')
  const { error } = await supabase.from('projects').delete().eq('id', id)
  if (error) throw error
}

export async function reorderAdminProjects(orderedIds: string[]): Promise<void> {
  if (!supabase) return
  const updates = orderedIds.map((id, index) =>
    supabase!.from('projects').update({ sort_order: index }).eq('id', id)
  )
  await Promise.all(updates)
}

// --- Achievements ---
export async function getAdminAchievements(): Promise<DbAchievement[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('achievements')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}

export async function createAdminAchievement(ach: Database['public']['Tables']['achievements']['Insert']): Promise<DbAchievement> {
  if (!supabase) throw new Error('Supabase client not initialized')
  const { data, error } = await supabase.from('achievements').insert(ach).select().single()
  if (error) throw error
  return data
}

export async function updateAdminAchievement(id: string, updates: Partial<DbAchievement>): Promise<DbAchievement> {
  if (!supabase) throw new Error('Supabase client not initialized')
  const { data, error } = await supabase.from('achievements').update(updates).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function deleteAdminAchievement(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase client not initialized')
  const { error } = await supabase.from('achievements').delete().eq('id', id)
  if (error) throw error
}

export async function reorderAdminAchievements(orderedIds: string[]): Promise<void> {
  if (!supabase) return
  const updates = orderedIds.map((id, index) =>
    supabase!.from('achievements').update({ sort_order: index }).eq('id', id)
  )
  await Promise.all(updates)
}

// --- Skills ---
export async function getAdminSkills(): Promise<DbSkill[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('skills')
    .select('*')
    .order('sort_order', { ascending: true })
  if (error) throw error
  return data || []
}

export async function createAdminSkill(skill: Database['public']['Tables']['skills']['Insert']): Promise<DbSkill> {
  if (!supabase) throw new Error('Supabase client not initialized')
  const { data, error } = await supabase.from('skills').insert(skill).select().single()
  if (error) throw error
  return data
}

export async function updateAdminSkill(id: string, updates: Partial<DbSkill>): Promise<DbSkill> {
  if (!supabase) throw new Error('Supabase client not initialized')
  const { data, error } = await supabase.from('skills').update(updates).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function deleteAdminSkill(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase client not initialized')
  const { error } = await supabase.from('skills').delete().eq('id', id)
  if (error) throw error
}

export async function reorderAdminSkills(orderedIds: string[]): Promise<void> {
  if (!supabase) return
  const updates = orderedIds.map((id, index) =>
    supabase!.from('skills').update({ sort_order: index }).eq('id', id)
  )
  await Promise.all(updates)
}

// --- Social Links ---
export async function getAdminSocialLinks(): Promise<DbSocialLink[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('social_links')
    .select('*')
    .order('sort_order', { ascending: true })
  if (error) throw error
  return data || []
}

export async function createAdminSocialLink(link: Database['public']['Tables']['social_links']['Insert']): Promise<DbSocialLink> {
  if (!supabase) throw new Error('Supabase client not initialized')
  const { data, error } = await supabase.from('social_links').insert(link).select().single()
  if (error) throw error
  return data
}

export async function updateAdminSocialLink(id: string, updates: Partial<DbSocialLink>): Promise<DbSocialLink> {
  if (!supabase) throw new Error('Supabase client not initialized')
  const { data, error } = await supabase.from('social_links').update(updates).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function deleteAdminSocialLink(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase client not initialized')
  const { error } = await supabase.from('social_links').delete().eq('id', id)
  if (error) throw error
}

export async function reorderAdminSocialLinks(orderedIds: string[]): Promise<void> {
  if (!supabase) return
  const updates = orderedIds.map((id, index) =>
    supabase!.from('social_links').update({ sort_order: index }).eq('id', id)
  )
  await Promise.all(updates)
}

// --- Site Settings ---
export async function getAdminSiteSettings(): Promise<DbSiteSetting[]> {
  if (!supabase) return []
  const { data, error } = await supabase.from('site_settings').select('*').order('key', { ascending: true })
  if (error) throw error
  return data || []
}

export async function updateAdminSiteSetting(key: string, value: string, description?: string): Promise<DbSiteSetting> {
  if (!supabase) throw new Error('Supabase client not initialized')
  const { data, error } = await supabase
    .from('site_settings')
    .upsert({ key, value, description })
    .select()
    .single()
  if (error) throw error
  return data
}

// --- Storage Media Upload & Delete ---
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB

export async function uploadMediaImage(file: File, folder = 'uploads'): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured')

  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error(`Unsupported file type: ${file.type}. Allowed formats: PNG, JPEG, WebP, GIF, SVG.`)
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error(`File size ${(file.size / 1024 / 1024).toFixed(1)}MB exceeds maximum 5MB limit.`)
  }

  const cleanFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_').toLowerCase()
  const filePath = `${folder}/${Date.now()}_${cleanFileName}`

  const { error: uploadError } = await supabase.storage
    .from('portfolio-media')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    })

  if (uploadError) {
    throw new Error(`Upload failed: ${uploadError.message}`)
  }

  const { data } = supabase.storage.from('portfolio-media').getPublicUrl(filePath)
  return data.publicUrl
}

export async function deleteMediaImage(urlOrPath: string): Promise<void> {
  if (!supabase || !urlOrPath) return
  try {
    let storagePath = urlOrPath
    if (urlOrPath.includes('/portfolio-media/')) {
      storagePath = urlOrPath.split('/portfolio-media/')[1]
    }
    await supabase.storage.from('portfolio-media').remove([storagePath])
  } catch (err) {
    console.warn('Could not delete storage image:', err)
  }
}
