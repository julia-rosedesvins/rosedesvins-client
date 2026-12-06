'use client';
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Eye, EyeOff, Lock, Mail, Shield, AlertCircle } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { adminService, ApiError, AdminUser } from "@/services/admin.service";
import { useAdmin } from "@/contexts/AdminContext";

export default function AdminLogin() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string>("");
    const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
    const [challengeId, setChallengeId] = useState<string | null>(null);
    const [otpCode, setOtpCode] = useState("");
    const [isResending, setIsResending] = useState(false);
    const router = useRouter();
    const { login, isAuthenticated } = useAdmin();

    if (isAuthenticated) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center p-4">
                <div className="text-center">
                    <div className="w-8 h-8 border-2 border-[#3A7B59] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-600">Redirection vers le tableau de bord...</p>
                </div>
            </div>
        );
    }

    const completeLogin = (user: AdminUser) => {
        login({
            ...user,
            _id: user._id || user.id || '',
            id: user.id || user._id,
            accountStatus: user.accountStatus || 'active',
        });
        router.push('/admin/dashboard');
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError("");
        setValidationErrors({});

        try {
            const response = await adminService.login({
                email,
                password
            });

            if (response.data?.challengeId && (response.data.requiresTwoFactor || !response.data.user)) {
                setChallengeId(String(response.data.challengeId));
                setOtpCode("");
                return;
            }

            if (response.success && response.data?.user) {
                completeLogin(response.data.user);
            }
        } catch (err) {
            const apiError = err as ApiError;

            if (apiError.errors && apiError.errors.length > 0) {
                const errors: Record<string, string> = {};
                apiError.errors.forEach(error => {
                    errors[error.field] = error.message;
                });
                setValidationErrors(errors);
            } else {
                setError(apiError.message || 'Une erreur est survenue lors de la connexion');
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleVerifyOtp = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        if (!challengeId) {
            setError("Session de vérification expirée. Reconnectez-vous.");
            return;
        }

        if (!/^\d{6}$/.test(otpCode)) {
            setError("Veuillez entrer le code à 6 chiffres");
            return;
        }

        setIsLoading(true);
        try {
            const response = await adminService.verifyLogin2fa({
                challengeId,
                code: otpCode,
            });

            if (response.success && response.data?.user) {
                completeLogin(response.data.user);
            } else {
                setError(response.message || 'Code invalide ou expiré');
            }
        } catch (err) {
            const apiError = err as ApiError;
            setError(apiError.message || 'Code invalide ou expiré');
        } finally {
            setIsLoading(false);
        }
    };

    const handleResendOtp = async () => {
        if (!challengeId) return;
        setIsResending(true);
        setError("");
        try {
            const response = await adminService.resendLogin2fa({ challengeId });
            if (response.success && response.data?.challengeId) {
                setChallengeId(response.data.challengeId);
                setOtpCode("");
            } else {
                setError(response.message || 'Impossible de renvoyer le code');
            }
        } catch (err) {
            const apiError = err as ApiError;
            setError(apiError.message || 'Impossible de renvoyer le code');
        } finally {
            setIsResending(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center p-4">
            <div className="w-full max-w-md">
                <div className="text-center mb-6 lg:mb-8">
                    <div className="flex items-center justify-center mb-3 lg:mb-4">
                        <div
                            className="relative cursor-pointer hover:opacity-80 transition-opacity"
                            onClick={() => router.push('/')}
                        >
                            <Image
                                src="/assets/logo.png"
                                alt="Rose des Vins"
                                width={80}
                                height={80}
                                className="lg:w-20 lg:h-20 w-16 h-16 object-contain"
                                priority
                            />
                        </div>
                    </div>
                    <h1 className="text-xl lg:text-2xl font-bold text-gray-900 mb-1 lg:mb-2">
                        Rose des Vins
                    </h1>
                    <p className="text-xs lg:text-sm text-gray-600">
                        Administration - Espace sécurisé
                    </p>
                </div>

                <Card className="shadow-xl border-0">
                    <CardHeader className="space-y-1 pb-4 lg:pb-6">
                        <CardTitle className="text-lg lg:text-xl font-bold text-center text-gray-900 flex items-center justify-center space-x-2">
                            <Shield className="h-5 w-5" style={{ color: '#3A7B59' }} />
                            <span>{challengeId ? 'Vérification' : 'Administration'}</span>
                        </CardTitle>
                        <p className="text-xs lg:text-sm text-gray-600 text-center">
                            {challengeId
                                ? 'Entrez le code reçu par email'
                                : "Accédez au panneau d'administration"}
                        </p>
                    </CardHeader>
                    <CardContent>
                        {error && (
                            <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
                                <div className="flex items-center space-x-2">
                                    <AlertCircle className="h-4 w-4 text-red-600" />
                                    <span className="text-sm text-red-800">{error}</span>
                                </div>
                            </div>
                        )}

                        {challengeId ? (
                            <form onSubmit={handleVerifyOtp} className="space-y-4 lg:space-y-6">
                                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                                    <div className="flex items-start space-x-2">
                                        <Shield className="h-4 w-4 text-[#3A7B59] mt-0.5" />
                                        <p className="text-xs text-gray-700">
                                            Un code à 6 chiffres a été envoyé à <strong>{email}</strong>.
                                            Il expire dans 10 minutes.
                                        </p>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="otp" className="text-xs lg:text-sm font-medium">
                                        Code de vérification
                                    </Label>
                                    <Input
                                        id="otp"
                                        type="text"
                                        inputMode="numeric"
                                        autoComplete="one-time-code"
                                        placeholder="000000"
                                        value={otpCode}
                                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                        className="h-10 lg:h-11 text-center text-lg tracking-[0.4em] font-mono border-gray-300 focus:ring-2 focus:ring-opacity-50"
                                        style={{ '--tw-ring-color': '#3A7B59' } as React.CSSProperties}
                                        required
                                    />
                                </div>

                                <Button
                                    type="submit"
                                    disabled={isLoading || otpCode.length !== 6}
                                    className="w-full h-10 lg:h-11 text-white font-medium text-xs lg:text-sm hover:opacity-90 transition-opacity"
                                    style={{ backgroundColor: '#3A7B59' }}
                                >
                                    {isLoading ? (
                                        <div className="flex items-center space-x-2">
                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                            <span>Vérification...</span>
                                        </div>
                                    ) : (
                                        "Valider le code"
                                    )}
                                </Button>

                                <div className="flex items-center justify-between text-xs lg:text-sm">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setChallengeId(null);
                                            setOtpCode("");
                                            setError("");
                                        }}
                                        className="text-gray-600 hover:underline"
                                    >
                                        Retour
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleResendOtp}
                                        disabled={isResending}
                                        className="hover:underline disabled:opacity-50"
                                        style={{ color: '#3A7B59' }}
                                    >
                                        {isResending ? 'Envoi...' : 'Renvoyer le code'}
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <form onSubmit={handleSubmit} className="space-y-4 lg:space-y-6">
                                <div className="space-y-2">
                                    <Label htmlFor="email" className="text-xs lg:text-sm font-medium">
                                        Adresse email admin
                                    </Label>
                                    <div className="relative">
                                        <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                        <Input
                                            id="email"
                                            type="email"
                                            placeholder="admin@rosedesvins.com"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className={`pl-10 h-10 lg:h-11 text-xs lg:text-sm border-gray-300 focus:ring-2 focus:ring-opacity-50 ${
                                                validationErrors.email ? 'border-red-300 focus:ring-red-500' : ''
                                            }`}
                                            style={{
                                                '--tw-ring-color': validationErrors.email ? '#ef4444' : '#3A7B59'
                                            } as React.CSSProperties}
                                            required
                                        />
                                    </div>
                                    {validationErrors.email && (
                                        <p className="text-xs text-red-600 mt-1">{validationErrors.email}</p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="password" className="text-xs lg:text-sm font-medium">
                                        Mot de passe admin
                                    </Label>
                                    <div className="relative">
                                        <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                        <Input
                                            id="password"
                                            type={showPassword ? "text" : "password"}
                                            placeholder="Mot de passe sécurisé"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            className={`pl-10 pr-10 h-10 lg:h-11 text-xs lg:text-sm border-gray-300 focus:ring-2 focus:ring-opacity-50 ${
                                                validationErrors.password ? 'border-red-300 focus:ring-red-500' : ''
                                            }`}
                                            style={{
                                                '--tw-ring-color': validationErrors.password ? '#ef4444' : '#3A7B59'
                                            } as React.CSSProperties}
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                        >
                                            {showPassword ? (
                                                <EyeOff className="h-4 w-4" />
                                            ) : (
                                                <Eye className="h-4 w-4" />
                                            )}
                                        </button>
                                    </div>
                                    {validationErrors.password && (
                                        <p className="text-xs text-red-600 mt-1">{validationErrors.password}</p>
                                    )}
                                </div>

                                <div className="flex justify-end">
                                    <Link
                                        href="/admin/forgot-password"
                                        className="text-xs lg:text-sm hover:underline"
                                        style={{ color: '#3A7B59' }}
                                    >
                                        Accès oublié ?
                                    </Link>
                                </div>

                                <Button
                                    type="submit"
                                    disabled={isLoading}
                                    className="w-full h-10 lg:h-11 text-white font-medium text-xs lg:text-sm hover:opacity-90 transition-opacity"
                                    style={{ backgroundColor: '#3A7B59' }}
                                >
                                    {isLoading ? (
                                        <div className="flex items-center space-x-2">
                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                            <span>Connexion...</span>
                                        </div>
                                    ) : (
                                        "Accéder à l'administration"
                                    )}
                                </Button>
                            </form>
                        )}

                        <Separator className="my-4 lg:my-6" />

                        <div className="text-center">
                            <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 mb-4">
                                <div className="flex items-center justify-center space-x-2 mb-1">
                                    <Shield className="h-4 w-4 text-orange-600" />
                                    <span className="text-xs font-medium text-orange-800">Zone sécurisée</span>
                                </div>
                                <p className="text-xs text-orange-700">
                                    Cet espace est réservé aux administrateurs autorisés. Toutes les connexions sont surveillées.
                                </p>
                            </div>

                            <p className="text-xs text-gray-500">
                                En vous connectant, vous acceptez la{" "}
                                <Link
                                    href="/admin/security-policy"
                                    className="hover:underline"
                                    style={{ color: '#3A7B59' }}
                                >
                                    politique de sécurité
                                </Link>
                                {" "}de l'administration.
                            </p>
                        </div>
                    </CardContent>
                </Card>

                <div className="text-center mt-4 lg:mt-6">
                    <p className="text-xs lg:text-sm text-gray-600">
                        Support technique admin :{" "}
                        <Link
                            href="/admin/support"
                            className="font-medium hover:underline"
                            style={{ color: '#3A7B59' }}
                        >
                            Assistance prioritaire
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
