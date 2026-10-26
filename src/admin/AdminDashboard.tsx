import React, { useState } from 'react'
import { AuthProvider } from '../context/AuthContext'
import { AdminLayout, type AdminSectionKey } from './AdminLayout'
import { OverviewSection } from './sections/OverviewSection'
import { PreviewSection } from './sections/PreviewSection'
import { ProfileSection } from './sections/ProfileSection'
import { ProjectsSection } from './sections/ProjectsSection'
import { AchievementsSection } from './sections/AchievementsSection'
import { SkillsSection } from './sections/SkillsSection'
import { SocialLinksSection } from './sections/SocialLinksSection'
import { ContactSection } from './sections/ContactSection'
import { SettingsSection } from './sections/SettingsSection'
import './admin.css'

function AdminDashboardInner() {
  const [currentSection, setCurrentSection] = useState<AdminSectionKey>('overview')

  const handleNavigate = (section: string) => {
    setCurrentSection(section as AdminSectionKey)
  }

  const renderSection = () => {
    switch (currentSection) {
      case 'overview':
        return <OverviewSection onNavigate={handleNavigate} />
      case 'preview':
        return <PreviewSection />
      case 'profile':
        return <ProfileSection />
      case 'projects':
        return <ProjectsSection />
      case 'achievements':
        return <AchievementsSection />
      case 'skills':
        return <SkillsSection />
      case 'social':
        return <SocialLinksSection />
      case 'contact':
        return <ContactSection />
      case 'settings':
        return <SettingsSection />
      default:
        return <OverviewSection onNavigate={handleNavigate} />
    }
  }

  return (
    <AdminLayout
      currentSection={currentSection}
      onSelectSection={setCurrentSection}
    >
      {renderSection()}
    </AdminLayout>
  )
}

export const AdminDashboard: React.FC = () => {
  return (
    <div className="admin-shell">
      <AuthProvider>
        <AdminDashboardInner />
      </AuthProvider>
    </div>
  )
}
export default AdminDashboard
