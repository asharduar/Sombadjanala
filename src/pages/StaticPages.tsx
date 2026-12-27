import { useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SeoHead } from '../components/SeoHead';
import { submitContactMessage } from '../lib/firestoreService';
import { useLang } from '../contexts/LangContext';

export function AboutPage() {
  const { t } = useLang();
  return (
    <PublicLayout>
      <SeoHead
        title={`${t('আমাদের সম্পর্কে', 'About Us')} — সংবাদ জানালা`}
        description="সংবাদ জানালার সম্পাদকীয় নীতিমালা, লক্ষ্য এবং নির্ভরযোগ্য সাংবাদিকতার মানদণ্ড।"
        canonicalPath="/about"
      />
      <div className="mx-auto max-w-[820px] px-4 sm:px-6 py-10">
        <div className="bg-white border border-[#DDE3EE] p-6 sm:p-10 space-y-5">
          <h1 className="text-3xl font-bold text-[#071B3A] border-b-2 border-[#071B3A] pb-3">
            {t('সংবাদ জানালা সম্পর্কে', 'About Sangbad Janala')}
          </h1>
          <div className="article-prose">
            <p>
              <strong>সংবাদ জানালা (Sangbad Janala)</strong> হলো একটি আধুনিক ডিজিটাল সংবাদমাধ্যম, যার মূল লক্ষ্য—<strong>“দেশ ও বিশ্বের খবর, সহজ ভাষায়।”</strong>
            </p>
            <p>
              আমরা বাংলাদেশ ও আন্তর্জাতিক অঙ্গনের গুরুত্বপূর্ণ সংবাদসমূহ নির্ভরযোগ্য উৎস থেকে সংগ্রহ করে নিরপেক্ষ, প্রাঞ্জল ও সহজ বাংলায় পাঠকদের কাছে পৌঁছে দিই। প্রতিটি প্রতিবেদনে মূল সূত্রের নাম ও লিংক স্পষ্টভাবে উল্লেখ করা হয়।
            </p>
            <p>
              <strong>আমাদের সম্পাদকীয় অঙ্গীকার:</strong> কোনো গুজব, ভিত্তিহীন অভিযোগ বা বানোয়াট উদ্ধৃতি আমরা প্রকাশ করি না। প্রতিটি প্রতিবেদন প্রকাশের আগে সম্পাদকীয় যাচাই ও অনুমোদনের মধ্য দিয়ে যায়।
            </p>
            <p>
              যেসব ছবি সম্পাদকীয় অলংকরণ হিসেবে ব্যবহার করা হয়, সেগুলোতে স্পষ্টভাবে “সম্পাদকীয় অলংকরণ” লেখা থাকে—এগুলো কখনোই বাস্তব ঘটনার আলোকচিত্র হিসেবে উপস্থাপন করা হয় না।
            </p>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

export function ContactPage() {
  const { t } = useLang();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2 || subject.trim().length < 2 || message.trim().length < 10) {
      setError(t('সব ঘর সঠিকভাবে পূরণ করুন (বার্তা কমপক্ষে ১০ অক্ষর)।', 'Please complete all fields (message must be at least 10 characters).'));
      return;
    }
    setSubmitting(true);
    try {
      await submitContactMessage({ name, email, subject, message });
      setDone(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch {
      setError(t('বার্তা পাঠানো যায়নি। অনুগ্রহ করে পরে আবার চেষ্টা করুন।', 'Could not send message. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <SeoHead
        title={`${t('যোগাযোগ', 'Contact Us')} — সংবাদ জানালা`}
        description="সংবাদ জানালার সম্পাদকীয় ডেস্কের সাথে যোগাযোগ করুন।"
        canonicalPath="/contact"
      />
      <div className="mx-auto max-w-[760px] px-4 sm:px-6 py-10">
        <div className="bg-white border border-[#DDE3EE] p-6 sm:p-10">
          <h1 className="text-3xl font-bold text-[#071B3A] border-b-2 border-[#071B3A] pb-3 mb-4">
            {t('যোগাযোগ করুন', 'Contact Us')}
          </h1>
          <p className="text-sm text-[#4A5B75] mb-6 leading-relaxed">
            {t(
              'সংবাদ সংশোধনী, পরামর্শ, বিজ্ঞাপন বা সাধারণ যেকোনো বিষয়ে আমাদের বার্তাকক্ষে লিখুন।',
              'Write to our editorial desk for corrections, story tips, feedback, or general inquiries.'
            )}
          </p>

          {done ? (
            <div className="border border-emerald-200 bg-emerald-50 p-6 text-emerald-900 flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">{t('আপনার বার্তা সফলভাবে জমা হয়েছে।', 'Your message has been submitted.')}</p>
                <p className="text-sm mt-1">
                  {t('সম্পাদকীয় টিম পর্যালোচনা করে প্রয়োজনে আপনার ইমেইলে যোগাযোগ করবে।', 'Our team will review it and respond to your email if needed.')}
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && <p className="text-sm text-[#E51B2A] font-medium">{error}</p>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#071B3A] mb-1.5">{t('আপনার নাম', 'Full Name')}</label>
                  <input
                    required
                    minLength={2}
                    maxLength={120}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full border border-[#CBD4E4] px-3.5 py-2.5 text-sm focus:border-[#071B3A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#071B3A] mb-1.5">{t('ইমেইল ঠিকানা', 'Email Address')}</label>
                  <input
                    required
                    type="email"
                    maxLength={160}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full border border-[#CBD4E4] px-3.5 py-2.5 text-sm focus:border-[#071B3A] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#071B3A] mb-1.5">{t('বিষয়', 'Subject')}</label>
                <input
                  required
                  minLength={2}
                  maxLength={200}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full border border-[#CBD4E4] px-3.5 py-2.5 text-sm focus:border-[#071B3A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#071B3A] mb-1.5">{t('বার্তা', 'Message')}</label>
                <textarea
                  required
                  rows={5}
                  minLength={10}
                  maxLength={3000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full border border-[#CBD4E4] px-3.5 py-2.5 text-sm focus:border-[#071B3A] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 bg-[#071B3A] text-white text-sm font-semibold hover:bg-[#E51B2A] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {submitting ? t('পাঠানো হচ্ছে...', 'Sending...') : t('বার্তা পাঠান', 'Send Message')}
              </button>
            </form>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}

export function PrivacyPage() {
  const { t } = useLang();
  return (
    <PublicLayout>
      <SeoHead
        title={`${t('গোপনীয়তা নীতি', 'Privacy Policy')} — সংবাদ জানালা`}
        description="সংবাদ জানালার পাঠক গোপনীয়তা নীতি ও তথ্য সুরক্ষা বিবরণী।"
        canonicalPath="/privacy"
      />
      <div className="mx-auto max-w-[820px] px-4 sm:px-6 py-10">
        <div className="bg-white border border-[#DDE3EE] p-6 sm:p-10">
          <h1 className="text-3xl font-bold text-[#071B3A] border-b-2 border-[#071B3A] pb-3 mb-5">
            {t('গোপনীয়তা নীতি', 'Privacy Policy')}
          </h1>
          <div className="article-prose">
            <p>সংবাদ জানালা পাঠকদের ব্যক্তিগত তথ্যের গোপনীয়তা রক্ষায় প্রতিশ্রুতিবদ্ধ। সাধারণ পাঠকরা কোনো লগইন বা ব্যক্তিগত তথ্য প্রদান ছাড়াই আমাদের প্রকাশিত সংবাদ পড়তে পারেন।</p>
            <p>যোগাযোগ ফর্মের মাধ্যমে পাঠানো নাম, ইমেইল ও বার্তা কেবল সম্পাদকীয় যোগাযোগের জন্য নিরাপদভাবে সংরক্ষিত থাকে এবং অনুমোদিত সম্পাদক ব্যতীত অন্য কেউ তা দেখতে পারে না।</p>
            <p>পাঠকদের ব্যক্তিগত তথ্য কোনো তৃতীয় পক্ষের কাছে বিক্রি বা শেয়ার করা হয় না।</p>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

export function TermsPage() {
  const { t } = useLang();
  return (
    <PublicLayout>
      <SeoHead
        title={`${t('ব্যবহারের শর্তাবলি', 'Terms & Conditions')} — সংবাদ জানালা`}
        description="সংবাদ জানালা ওয়েবসাইট ব্যবহারের শর্তাবলি এবং কপিরাইট নীতিমালা।"
        canonicalPath="/terms"
      />
      <div className="mx-auto max-w-[820px] px-4 sm:px-6 py-10">
        <div className="bg-white border border-[#DDE3EE] p-6 sm:p-10">
          <h1 className="text-3xl font-bold text-[#071B3A] border-b-2 border-[#071B3A] pb-3 mb-5">
            {t('ব্যবহারের শর্তাবলি', 'Terms and Conditions')}
          </h1>
          <div className="article-prose">
            <p>সংবাদ জানালায় প্রকাশিত সকল মৌলিক বাংলা প্রতিবেদন, বিশ্লেষণ ও সম্পাদকীয় অলংকরণ সংবাদ জানালার নিজস্ব সম্পত্তি। উৎস উল্লেখ ছাড়া পুনঃপ্রকাশ করা যাবে না।</p>
            <p>তৃতীয় পক্ষের সংবাদের ক্ষেত্রে আমরা কেবল মৌলিক তথ্য সংক্ষিপ্ত করে নতুনভাবে লিখি এবং মূল সংবাদমাধ্যমের নাম ও লিংক সংযুক্ত রাখি।</p>
            <p>ওয়েবসাইটের নিরাপত্তা বিঘ্নিত করার চেষ্টা, স্বয়ংক্রিয় স্প্যামিং বা অননুমোদিত প্রবেশের চেষ্টা সম্পূর্ণ নিষিদ্ধ।</p>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
