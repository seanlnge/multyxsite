"use client";

import React, { useState } from 'react';
import { api } from '~/trpc/react';
import { Card, CardContent, CardHeader } from '~/app/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import Link from 'next/link';
import { Textarea } from '../components/ui/textarea';
import { useToast } from "../components/hooks/use-toast";
import { Select, SelectContent, SelectValue, SelectTrigger, SelectItem } from '../components/ui/select';
import type { Template } from '~/server/workspace/templates';

export function UserSetupFlow() {
    const [step, setStep] = useState(1);
    const [displayName, setDisplayName] = useState("");
    const [description, setDescription] = useState("Hello! Welcome to Multyx. This is my description.");
    const [gameName, setGameName] = useState("");
    const [template, setTemplate] = useState("basic");
    const [loaded, setLoaded] = useState(true);
    const { toast } = useToast();

    const { mutate: updateProfile } = api.profile.updateProfile.useMutation({
        onSuccess: () => {
            setStep(prev => prev + 1);
            setLoaded(true);
        },
        onError: (error) => {
            toast({
                title: "Uh oh!",
                description: error.message ?? "Something went wrong. Please try again.",
                variant: "destructive"
            });
            setLoaded(true);
        }
    });

    const { mutate: createGame } = api.game.create.useMutation({
        onSuccess: () => {
            setStep(prev => prev + 1);
            setLoaded(true);
        },
        onError: (error) => {
            toast({
                title: "Uh oh!",
                description: error.message ?? "Something went wrong. Please try again.",
                variant: "destructive"
            });
            setLoaded(true);
        }
    });

    const nextStep = () => {
        if(step == 2) {
            if(displayName.length == 0) {
                return toast({
                    title: "Uh oh!",
                    description: "Please enter a display name",
                    variant: "destructive"
                });
            }
            setLoaded(false);
            updateProfile({ displayName, description });
        } else if(step == 3) {
            if(gameName.length == 0) {
                return toast({
                    title: "Uh oh!",
                    description: "Please enter a game name",
                    variant: "destructive"
                });
            }
            setLoaded(false);
            createGame({ name: gameName, description: "This is my first game on Multyx!", template: template as Template });
        } else {
            setStep(prev => prev + 1);
        }
    }
    const prevStep = () => setStep(prev => Math.min(1, prev - 1));

    return (<div className="flex justify-center items-center min-h-screen bg-[url(/gradient_purple.png)] bg-cover bg-center">
        <Card className="w-full max-w-xl p-6 shadow-xl shadow-black/30 hover:shadow-black/50 transition-all duration-300">
            <CardHeader>
                <h1 className="text-xl font-bold">
                    {step === 1 && 'Welcome to Multyx!'}
                    {step === 2 && 'Pick Your Display Name'}
                    {step === 3 && 'Create Your First Game'}
                    {step === 4 && 'Setup Complete!'}
                </h1>
            </CardHeader>
            <CardContent>
                { !loaded && (<Spinner />)}
                {step === 1 && loaded && (
                    <div>
                        <p>We are excited to have you on board! Let&apos;s get started.</p>
                    </div>
                )}
                {step === 2 && loaded && (
                    <div className="flex flex-col gap-8">
                        <div>
                            <p>What would you like to be called?</p>
                            <Input
                                type="text"
                                name="usename"
                                placeholder="Display Name"
                                value={displayName}
                                max={256}
                                onChange={e => setDisplayName(e.target.value)}
                            />
                        </div>
                        <div>
                            <p>Add a small description about yourself (optional)</p>
                            <Textarea
                                maxLength={4096}
                                placeholder="Your description"
                                value={description}
                                onChange={e => setDescription(e.target.value)}
                            />
                        </div>
                    </div>
                )}
                {step === 3 && loaded && (
                    <div className="flex flex-col gap-6">
                        <div>
                            <p>What should we call your game?</p>
                            <Input
                                type="text"
                                name="gamename"
                                placeholder="Game Name"
                                value={gameName}
                                max={256}
                                onChange={e => setGameName(e.target.value)}
                            />
                        </div>

                        <div>
                            <p>What template would you like to use?</p>
                            <Select onValueChange={(value) => setTemplate(value)}>
                                <SelectTrigger defaultValue="basic">
                                    <SelectValue placeholder="Basic" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="basic">Basic</SelectItem>
                                    <SelectItem value="blackjack">Blackjack</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                )}
                {step === 4 && loaded && (
                    <div>
                        <p>You are all set! Head over to your dashboard to start exploring.</p>
                        <br />
                        <p>To get you started, we&apos;ve gifted you <span className="font-bold text-m-primary">400 deploy tokens</span>. Thank you for choosing Multyx!</p>
                    </div>
                )}
            </CardContent>
            <div className="flex justify-between mt-4">
                {step > 1 && (
                    <Button variant="outline" onClick={prevStep}>Back</Button>
                )}
                {step < 4 ? (
                    <Button onClick={nextStep}>Next</Button>
                ) : (
                    <Link href="/profile">
                        <Button>Go to Dashboard</Button>
                    </Link>
                )}
            </div>
        </Card>
    </div>);
};
