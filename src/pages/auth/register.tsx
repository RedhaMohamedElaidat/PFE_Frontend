// pages/Register.tsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, CheckCircle, ArrowRight, Sparkles, X, GraduationCap, Shield, Award, ChevronRight, Loader2 } from 'lucide-react';
import { registerUser, loginUser, connectOrcidAfterRegister, updateResearchField, upgradeToResearcher } from "../../services/api";


export const Register: React.FC = () => {
  const navigate = useNavigate();
  
  // ═══════════════════════════════════════════════════════════════════════════
  // STATE MANAGEMENT
  // ═══════════════════════════════════════════════════════════════════════════
  
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [registrationError, setRegistrationError] = useState<string | null>(null);
  
  // ─── Modales ───
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeChoice, setUpgradeChoice] = useState<boolean | null>(null);
  
  // ─── Upgrade Data ───
  const [orcid, setOrcid] = useState('');
  const [orcidError, setOrcidError] = useState('');
  const [researchField, setResearchField] = useState('');
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [upgradeSyncStats, setUpgradeSyncStats] = useState<any>(null);
  
  // ─── Créé User Info ───
  const [createdUser, setCreatedUser] = useState<any>(null);

  // ─── Form Data ───
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    agreeToTerms: false,
    orcid: '',        // NOUVEAU: ORCID dans le formulaire principal
    researchField: '' // NOUVEAU: Research field dans le formulaire principal
  });
  
  const [errors, setErrors] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    agreeToTerms: '',
    orcid: ''         // NOUVEAU: erreur ORCID
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // VALIDATIONS
  // ═══════════════════════════════════════════════════════════════════════════

  const validateEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const validatePassword = (password: string) => /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(password);
  const validateORCID = (orcid: string) => /^\d{4}-\d{4}-\d{4}-\d{3}[0-9X]$/.test(orcid);

  // ═══════════════════════════════════════════════════════════════════════════
  // REGISTER SUBMISSION (avec ORCID direct)
  // ═══════════════════════════════════════════════════════════════════════════

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let newErrors = { 
      firstName: '', lastName: '', email: '', password: '', 
      confirmPassword: '', agreeToTerms: '', orcid: '' 
    };
    let hasError = false;

    if (!formData.firstName.trim()) { newErrors.firstName = 'First name is required'; hasError = true; }
    if (!formData.lastName.trim()) { newErrors.lastName = 'Last name is required'; hasError = true; }
    if (!formData.email) { newErrors.email = 'Email is required'; hasError = true; }
    else if (!validateEmail(formData.email)) { newErrors.email = 'Invalid email format'; hasError = true; }
    if (!formData.password) { newErrors.password = 'Password is required'; hasError = true; }
    else if (!validatePassword(formData.password)) { newErrors.password = 'Min. 8 characters with uppercase, lowercase, and number'; hasError = true; }
    if (!formData.confirmPassword) { newErrors.confirmPassword = 'Please confirm your password'; hasError = true; }
    else if (formData.password !== formData.confirmPassword) { newErrors.confirmPassword = 'Passwords do not match'; hasError = true; }
    if (!formData.agreeToTerms) { newErrors.agreeToTerms = 'You must accept the terms and conditions'; hasError = true; }
    
    // NOUVEAU: Validation ORCID obligatoire
    if (!formData.orcid.trim()) { 
      newErrors.orcid = 'ORCID is required to create a researcher account'; 
      hasError = true; 
    } else if (!validateORCID(formData.orcid)) { 
      newErrors.orcid = 'Invalid ORCID format (e.g., 0000-0002-1825-0097)'; 
      hasError = true; 
    }

    setErrors(newErrors);
    
    if (!hasError) {
      setIsLoading(true);
      setRegistrationError(null);
      
      try {
        const username = `${formData.firstName.toLowerCase()}.${formData.lastName.toLowerCase()}`;
        const userData = {
          username: username,
          email: formData.email,
          password: formData.password,
          password2: formData.confirmPassword,
          first_name: formData.firstName,
          last_name: formData.lastName,
        };
        
        // ✅ STEP 1: Register user
        const registerResponse = await registerUser(userData);
        
        if (registerResponse.data.success) {
          setCreatedUser(registerResponse.data.user);
          
          // ✅ STEP 2: Auto-login
          const loginResponse = await loginUser({
            username: username,
            password: formData.password
          });
          
          localStorage.setItem('access_token', loginResponse.data.access);
          localStorage.setItem('refresh_token', loginResponse.data.refresh);
          localStorage.setItem('user', JSON.stringify(registerResponse.data.user));
          
          // ✅ STEP 3: Appeler directement l'API ORCID avec l'ORCID saisi
          try {
            const orcidResponse = await upgradeToResearcher({
              orcid: formData.orcid
            });
            
            // ✅ STEP 4: Update research field if provided
            if (formData.researchField.trim()) {
              await updateResearchField(formData.researchField);
            }
            
            // ✅ STEP 5: Store sync stats for feedback
            setUpgradeSyncStats(orcidResponse.data?.sync_stats || {});
            
            // ✅ STEP 6: Show success modal (compte + ORCID connecté)
            setShowSuccessModal(true);
            
          } catch (orcidError: any) {
            console.error('ORCID connection error:', orcidError);
            // L'utilisateur est créé mais l'ORCID a échoué
            setRegistrationError(`Account created, but ORCID connection failed: ${orcidError.response?.data?.error || orcidError.message}. You can connect it later from your profile.`);
            setShowSuccessModal(true); // On montre quand même la modal de succès
          }
          
        } else {
          setRegistrationError(registerResponse.data.message || 'Registration failed');
        }
      } catch (error: any) {
        console.error('Registration error:', error);
        if (error.response?.data?.errors) {
          const backendErrors = error.response.data.errors;
          const firstError = Object.values(backendErrors)[0];
          setRegistrationError(firstError as string);
        } else if (error.response?.data?.message) {
          setRegistrationError(error.response.data.message);
        } else {
          setRegistrationError('Registration failed. Please try again.');
        }
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    
    // Formatage automatique pour l'ORCID
    if (name === 'orcid') {
      let formattedValue = value.replace(/[^0-9X-]/gi, '');
      formattedValue = formattedValue.slice(0, 19);
      setFormData({ ...formData, [name]: formattedValue });
      setErrors({ ...errors, [name]: '' });
    } else {
      setFormData({ ...formData, [name]: type === 'checkbox' ? checked : value });
      setErrors({ ...errors, [name]: '' });
    }
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // SUCCESS MODAL → REDIRECT
  // ═══════════════════════════════════════════════════════════════════════════

  const handleSuccessContinue = () => {
    setShowSuccessModal(false);
    navigate('/dashboard');
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // PASSWORD STRENGTH INDICATOR
  // ═══════════════════════════════════════════════════════════════════════════

  const getPasswordStrength = () => {
    const p = formData.password;
    if (!p) return { strength: 0, label: '', color: '' };
    let s = 0;
    if (p.length >= 8) s++;
    if (/[a-z]/.test(p)) s++;
    if (/[A-Z]/.test(p)) s++;
    if (/\d/.test(p)) s++;
    if (/[^a-zA-Z\d]/.test(p)) s++;
    if (s <= 2) return { strength: 33, label: 'Weak', color: 'bg-red-500' };
    if (s <= 3) return { strength: 66, label: 'Medium', color: 'bg-orange-500' };
    return { strength: 100, label: 'Strong', color: 'bg-green-500' };
  };

  const passwordStrength = getPasswordStrength();

  // ═══════════════════════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════════════════════

  return (
    <>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
        <div className="w-full max-w-2xl">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold mb-2" style={{ color: '#2563EB' }}>BiblioPro</h1>
            <p className="text-gray-600">Join our research community</p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Create Researcher Account</h2>
              <p className="text-sm text-gray-600 mt-1">Fill in your information to get started</p>
            </div>

            {registrationError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                {registrationError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* FIRST NAME & LAST NAME */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">First Name *</label>
                  <input type="text" name="firstName" value={formData.firstName} onChange={handleChange} placeholder="Rachid"
                    className={`w-full px-4 py-3 border ${errors.firstName ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all`} />
                  {errors.firstName && <p className="mt-1 text-sm text-red-600">{errors.firstName}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Last Name *</label>
                  <input type="text" name="lastName" value={formData.lastName} onChange={handleChange} placeholder="Benali"
                    className={`w-full px-4 py-3 border ${errors.lastName ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all`} />
                  {errors.lastName && <p className="mt-1 text-sm text-red-600">{errors.lastName}</p>}
                </div>
              </div>

              {/* EMAIL */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email Address *</label>
                <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="rachid.benali@university.dz"
                  className={`w-full px-4 py-3 border ${errors.email ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all`} />
                {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email}</p>}
              </div>

              {/* PASSWORD */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Password *</label>
                <div className="relative">
                  <input type={showPassword ? 'text' : 'password'} name="password" value={formData.password} onChange={handleChange}
                    placeholder="Create a strong password"
                    className={`w-full px-4 py-3 border ${errors.password ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all pr-12`} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700">
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password}</p>}
                {formData.password && (
                  <div className="mt-2">
                    <div className="flex justify-between mb-1">
                      <span className="text-xs text-gray-600">Password strength:</span>
                      <span className={`text-xs font-medium ${passwordStrength.label === 'Weak' ? 'text-red-600' : passwordStrength.label === 'Medium' ? 'text-orange-600' : 'text-green-600'}`}>{passwordStrength.label}</span>
                    </div>
                    <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div className={`h-full ${passwordStrength.color} transition-all duration-300`} style={{ width: `${passwordStrength.strength}%` }} />
                    </div>
                  </div>
                )}
                <p className="mt-1 text-xs text-gray-500">Min. 8 characters, 1 uppercase, 1 lowercase, 1 number</p>
              </div>

              {/* CONFIRM PASSWORD */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Confirm Password *</label>
                <div className="relative">
                  <input type={showConfirmPassword ? 'text' : 'password'} name="confirmPassword" value={formData.confirmPassword} onChange={handleChange}
                    placeholder="Re-enter your password"
                    className={`w-full px-4 py-3 border ${errors.confirmPassword ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all pr-12`} />
                  <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700">
                    {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                {errors.confirmPassword && <p className="mt-1 text-sm text-red-600">{errors.confirmPassword}</p>}
                {formData.confirmPassword && formData.password === formData.confirmPassword && (
                  <div className="mt-1 flex items-center text-green-600 text-sm">
                    <CheckCircle className="w-4 h-4 mr-1" /><span>Passwords match</span>
                  </div>
                )}
              </div>

              {/* NOUVEAU: ORCID INPUT - OBLIGATOIRE */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  ORCID iD * 
                  <span className="ml-1 text-xs text-gray-500">(required for researchers)</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="orcid"
                    value={formData.orcid}
                    maxLength={19}
                    onChange={handleChange}
                    placeholder="0000-0002-1825-0097"
                    className={`w-full px-4 py-3 border ${errors.orcid ? 'border-red-500 bg-red-50' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all pl-10`}
                  />
                  <img 
                    src="https://orcid.org/assets/vectors/orcid.logo.icon.svg" 
                    alt="ORCID" 
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5"
                  />
                </div>
                {errors.orcid && <p className="mt-1 text-sm text-red-600">{errors.orcid}</p>}
                <p className="mt-1 text-xs text-gray-500">Format: XXXX-XXXX-XXXX-XXXX (e.g., 0000-0002-1825-0097)</p>
              </div>

              {/* NOUVEAU: RESEARCH FIELD INPUT */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Research Field (Optional)</label>
                <input
                  type="text"
                  name="researchField"
                  value={formData.researchField}
                  onChange={handleChange}
                  placeholder="e.g., Artificial Intelligence, Materials Science"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Your primary area of research expertise
                </p>
              </div>

              {/* TERMS & CONDITIONS */}
              <div>
                <label className="flex items-start cursor-pointer">
                  <input type="checkbox" name="agreeToTerms" checked={formData.agreeToTerms} onChange={handleChange}
                    className={`w-4 h-4 mt-1 border-gray-300 rounded ${errors.agreeToTerms ? 'border-red-500' : ''}`} />
                  <span className="ml-2 text-sm text-gray-700">
                    I agree to the{' '}
                    <a href="#" className="font-medium hover:underline" style={{ color: '#2563EB' }}>Terms of Service</a>
                    {' '}and{' '}
                    <a href="#" className="font-medium hover:underline" style={{ color: '#2563EB' }}>Privacy Policy</a>
                  </span>
                </label>
                {errors.agreeToTerms && <p className="mt-1 text-sm text-red-600">{errors.agreeToTerms}</p>}
              </div>

              {/* ORCID INFO MESSAGE */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <Shield className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-blue-700">
                    Your ORCID will be used to automatically import your publications, track citations, 
                    and enhance your researcher profile. This information is kept secure and private.
                  </p>
                </div>
              </div>

              {/* SUBMIT BUTTON */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isLoading}
                  style={{ background: 'linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)' }}
                  className={`relative w-full py-4 px-6 rounded-xl font-bold text-base text-white flex items-center justify-center gap-3 transition-all duration-300 overflow-hidden shadow-lg active:scale-[0.98] ${isLoading ? 'cursor-wait opacity-80' : 'cursor-pointer'}`}
                >
                  <span className="absolute inset-0 overflow-hidden rounded-xl">
                    <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full hover:translate-x-full transition-transform duration-700" />
                  </span>
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Creating your researcher account...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" />
                      <span>Create My Researcher Account</span>
                      <ArrowRight className="w-5 h-5" />
                    </>
                  )}
                </button>
                <p className="text-center text-xs text-gray-400 mt-3">
                  🔒 Your data is secure and encrypted • ORCID will be connected automatically
                </p>
              </div>
            </form>

            <div className="mt-6 text-center">
              <p className="text-sm text-gray-600">
                Already have an account?{' '}
                <Link to="/login" className="font-semibold hover:underline" style={{ color: '#2563EB' }}>Sign in</Link>
              </p>
            </div>

            {/* ORCID HELP LINK */}
            <div className="mt-4 text-center">
              <a 
                href="https://orcid.org/register" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-xs text-gray-500 hover:text-blue-600 transition-colors inline-flex items-center gap-1"
              >
                <GraduationCap className="w-3 h-3" />
                Don't have an ORCID? Create one for free
              </a>
            </div>
          </div>

          <p className="text-center text-sm text-gray-500 mt-8">© 2026 BiblioPro. All rights reserved.</p>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════════════════
          ✅ MODAL: SUCCESS - ACCOUNT CREATED AVEC ORCID CONNECTÉ
          ════════════════════════════════════════════════════════════════════════════ */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 relative animate-in zoom-in duration-300">
            <div className="text-center">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-10 h-10 text-green-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Researcher Account Created! 🎉</h3>
              <p className="text-gray-600 mb-2">
                Welcome <span className="font-semibold">{formData.firstName} {formData.lastName}</span>!
              </p>
              <div className="bg-blue-50 rounded-lg p-3 mb-4">
                <div className="flex items-center justify-center gap-2 text-sm text-blue-700">
                  <img src="https://orcid.org/assets/vectors/orcid.logo.icon.svg" alt="ORCID" className="w-4 h-4" />
                  <span>ORCID <strong>{formData.orcid}</strong> connected successfully</span>
                </div>
                {formData.researchField && (
                  <p className="text-xs text-blue-600 mt-1">Research Field: {formData.researchField}</p>
                )}
              </div>
              <p className="text-gray-500 text-sm mb-6">
                Your publications are being synced automatically. You can access your dashboard to view your research impact.
              </p>
              
              <button
                onClick={handleSuccessContinue}
                className="w-full py-3 px-6 rounded-xl font-semibold text-white transition-all duration-200 flex items-center justify-center gap-2 hover:shadow-lg"
                style={{ background: 'linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)' }}
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};