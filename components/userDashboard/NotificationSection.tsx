'use client'

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Loader2, Save } from "lucide-react";
import { toast } from 'react-hot-toast';
import { 
  notificationPreferencesService, 
  NOTIFICATION_OPTIONS,
  CreateOrUpdateNotificationPreferencesRequest
} from "@/services/notification-preferences.service";

const TIMING_OPTIONS = [
  { value: NOTIFICATION_OPTIONS.ONE_HOUR, label: '1 heure' },
  { value: NOTIFICATION_OPTIONS.TWO_HOURS, label: '2 heures' },
  { value: NOTIFICATION_OPTIONS.DAY_BEFORE, label: 'La veille' },
  { value: NOTIFICATION_OPTIONS.NEVER, label: 'Jamais' },
] as const;

const DEFAULT_PREFERENCES: CreateOrUpdateNotificationPreferencesRequest = {
  // Backend: customer* = guest, provider* = domain owner
  customerNotificationBefore: NOTIFICATION_OPTIONS.DAY_BEFORE,
  providerNotificationBefore: NOTIFICATION_OPTIONS.TWO_HOURS,
  customerSmsNotificationBefore: NOTIFICATION_OPTIONS.NEVER,
  providerSmsNotificationBefore: NOTIFICATION_OPTIONS.NEVER,
  bookingAdvanceLimit: NOTIFICATION_OPTIONS.LAST_MINUTE,
};

type TimingField =
  | 'customerNotificationBefore'
  | 'providerNotificationBefore'
  | 'customerSmsNotificationBefore'
  | 'providerSmsNotificationBefore';

function TimingOptionGrid({
  field,
  idPrefix,
  value,
  onChange,
}: {
  field: TimingField;
  idPrefix: string;
  value: string | undefined;
  onChange: (field: TimingField, value: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:gap-4">
      {TIMING_OPTIONS.map((opt) => {
        const id = `${idPrefix}-${opt.value}`;
        return (
          <div
            key={id}
            className="flex items-center space-x-3 p-3 rounded-lg bg-gray-50/50 hover:bg-gray-50 transition-colors"
          >
            <Checkbox
              id={id}
              checked={value === opt.value}
              onCheckedChange={() => onChange(field, opt.value)}
              className="data-[state=checked]:bg-[#3A7B59] data-[state=checked]:border-[#3A7B59]"
            />
            <Label htmlFor={id} className="text-sm lg:text-base font-medium cursor-pointer">
              {opt.label}
            </Label>
          </div>
        );
      })}
    </div>
  );
}

export const NotificationSection = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const [preferences, setPreferences] =
    useState<CreateOrUpdateNotificationPreferencesRequest>(DEFAULT_PREFERENCES);

  useEffect(() => {
    loadNotificationPreferences();
  }, []);

  const loadNotificationPreferences = async () => {
    setIsLoading(true);
    try {
      const response = await notificationPreferencesService.getNotificationPreferences();

      if (response.data) {
        setPreferences({
          customerNotificationBefore:
            response.data.customerNotificationBefore || NOTIFICATION_OPTIONS.DAY_BEFORE,
          providerNotificationBefore:
            response.data.providerNotificationBefore || NOTIFICATION_OPTIONS.TWO_HOURS,
          customerSmsNotificationBefore:
            response.data.customerSmsNotificationBefore || NOTIFICATION_OPTIONS.NEVER,
          providerSmsNotificationBefore:
            response.data.providerSmsNotificationBefore || NOTIFICATION_OPTIONS.NEVER,
          bookingAdvanceLimit:
            response.data.bookingAdvanceLimit || NOTIFICATION_OPTIONS.LAST_MINUTE,
        });
        setHasChanges(false);
      } else {
        setPreferences(DEFAULT_PREFERENCES);
        setHasChanges(false);
      }
    } catch (error) {
      console.error('❌ Failed to load notification preferences:', error);
      toast.error('Erreur lors du chargement des préférences');
      setPreferences(DEFAULT_PREFERENCES);
    } finally {
      setIsLoading(false);
    }
  };

  const saveNotificationPreferences = async () => {
    setIsSaving(true);
    try {
      await notificationPreferencesService.createOrUpdateNotificationPreferences(preferences);
      toast.success('Préférences de notification sauvegardées avec succès');
      setHasChanges(false);
    } catch (error: any) {
      console.error('❌ Failed to save notification preferences:', error);
      toast.error(error?.message || 'Erreur lors de la sauvegarde');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePreferenceChange = (field: TimingField, value: string) => {
    setPreferences((prev) => ({
      ...prev,
      [field]: value,
    }));
    setHasChanges(true);
  };

  return (
    <Card className="mb-6 lg:mb-8 relative shadow-sm border-0 bg-white ring-1 ring-gray-200 hover:ring-gray-300 transition-all duration-200">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl lg:text-2xl font-semibold text-gray-900">
          Préférences de notification
        </CardTitle>
        <p className="text-gray-600 text-sm lg:text-base leading-relaxed mt-1">
          Choisissez quand les rappels e-mail et SMS sont envoyés automatiquement avant les
          réservations. Vous pouvez activer l&apos;un, l&apos;autre, ou les deux.
        </p>
      </CardHeader>
      <CardContent className="pt-2 space-y-6 lg:space-y-8">
        <div className="space-y-6 lg:space-y-8">
          {/* Provider email — vous */}
          <div className="space-y-4">
            <Label className="text-base lg:text-lg font-semibold text-gray-800">
              Quand souhaitez-vous recevoir un e-mail de rappel avant la réservation ?
            </Label>
            <TimingOptionGrid
              field="providerNotificationBefore"
              idPrefix="provider-email"
              value={preferences.providerNotificationBefore}
              onChange={handlePreferenceChange}
            />
          </div>

          {/* Customer email — le client */}
          <div className="space-y-4">
            <Label className="text-base lg:text-lg font-semibold text-gray-800">
              Quand souhaitez-vous que le client reçoive un e-mail de rappel avant la réservation ?
            </Label>
            <TimingOptionGrid
              field="customerNotificationBefore"
              idPrefix="customer-email"
              value={preferences.customerNotificationBefore}
              onChange={handlePreferenceChange}
            />
          </div>

          <div className="pt-2 border-t border-gray-200" />

          {/* Provider SMS — vous */}
          <div className="space-y-4">
            <Label className="text-base lg:text-lg font-semibold text-gray-800">
              Quand souhaitez-vous recevoir un SMS de rappel avant la réservation ?
            </Label>
            <p className="text-xs text-gray-500">
              Envoyé au numéro de téléphone de votre compte domaine.
            </p>
            <TimingOptionGrid
              field="providerSmsNotificationBefore"
              idPrefix="provider-sms"
              value={preferences.providerSmsNotificationBefore}
              onChange={handlePreferenceChange}
            />
          </div>

          {/* Customer SMS — le client */}
          <div className="space-y-4">
            <Label className="text-base lg:text-lg font-semibold text-gray-800">
              Quand souhaitez-vous que le client reçoive un SMS de rappel avant la réservation ?
            </Label>
            <p className="text-xs text-gray-500">
              Envoyé au numéro renseigné lors de la réservation. « Jamais » = SMS désactivé.
            </p>
            <TimingOptionGrid
              field="customerSmsNotificationBefore"
              idPrefix="customer-sms"
              value={preferences.customerSmsNotificationBefore}
              onChange={handlePreferenceChange}
            />
          </div>
        </div>

        <div className="mt-8 flex justify-end">
          <Button
            onClick={saveNotificationPreferences}
            disabled={!hasChanges || isSaving || isLoading}
            className="bg-[#3A7B59] hover:bg-[#2d5a43] text-white px-8 py-3 flex items-center gap-2 font-semibold text-base shadow-md hover:shadow-lg transition-all duration-200 disabled:opacity-60"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Sauvegarde...
              </>
            ) : (
              <>
                <Save className="h-5 w-5" />
                Sauvegarder les préférences
              </>
            )}
          </Button>
        </div>

        {isLoading && (
          <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center rounded-lg">
            <div className="flex items-center gap-3 text-[#3A7B59] bg-white px-6 py-3 rounded-lg shadow-lg">
              <Loader2 className="h-6 w-6 animate-spin" />
              <span className="font-medium">Chargement des préférences...</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
