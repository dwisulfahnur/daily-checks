import { Link } from 'react-router'
import { CONTACT, Page } from './Legal'

const link = 'font-medium text-indigo-600 hover:underline dark:text-indigo-400'

/** Public help page; also the Support URL of the App Store listing. */
export default function Support() {
  return (
    <Page title="Support" updated={false}>
      <p>
        Need help with Daily Checks? Most questions are answered below.
        {CONTACT && ' Still stuck, found a bug or have an idea? Email us at the address under Contact.'}
      </p>

      <h2>Signing in</h2>
      <ul>
        <li><strong>Do I need an account?</strong> No. Without one, your tasks are saved only on this device. Sign in from <strong>Settings</strong> to back them up and sync them to your other devices.</li>
        <li><strong>The sign-in email didn't arrive.</strong> Wait a minute and check your spam or junk folder. Make sure the address is spelled correctly, then try again.</li>
        <li><strong>The code doesn't work.</strong> Codes expire after a short while and only the newest one works. Request a new code and use it right away.</li>
        <li><strong>The link opened my browser instead of the app.</strong> In the iPhone and Mac apps, type the 6-digit code from the same email into the app instead.</li>
      </ul>

      <h2>Tasks and routines</h2>
      <ul>
        <li><strong>Why are my routines unchecked this morning?</strong> Each day starts fresh. Yesterday's checkmarks are kept in History.</li>
        <li><strong>A task disappeared.</strong> An unfinished one-off task from an earlier day is in the <strong>Overdue</strong> card at the top of Today. A "Some days" routine only shows on its chosen weekdays. Also check that the category filter is set to <strong>All</strong>.</li>
        <li><strong>I forgot to tick something off yesterday.</strong> Go back to yesterday with the week strip on Today and tick it there. History and streaks update.</li>
        <li><strong>Archive or Delete?</strong> Archive stops a routine from today on but keeps its history. Delete removes it together with its history.</li>
      </ul>

      <h2>Sync and devices</h2>
      <ul>
        <li><strong>My phone and computer show different things.</strong> Both need to be signed in with the same email. Changes from another device appear when you switch back to the app. If something still looks old, close and reopen the app.</li>
        <li><strong>Mac: I closed the window but the app is still running.</strong> That's on purpose: Daily Checks stays in the menu bar. Choose <strong>Quit Daily Checks</strong> in the menu bar menu, or press ⌘Q.</li>
      </ul>

      <h2>Your account and data</h2>
      <ul>
        <li><strong>Delete your account:</strong> <strong>Settings</strong> → <strong>Delete account</strong>. This permanently erases your account and everything in it.</li>
        <li>What we store and why: see the <Link className={link} to="/privacy">Privacy Policy</Link>.</li>
      </ul>
    </Page>
  )
}
