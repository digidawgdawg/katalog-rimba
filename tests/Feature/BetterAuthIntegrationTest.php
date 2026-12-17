<?php

namespace Tests\Feature;

use App\Auth\BetterAuthStore;
use App\Models\Order;
use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use PDO;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class BetterAuthIntegrationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['better_auth.database' => storage_path('framework/testing/better-auth/integration-'.getmypid().'.sqlite')]);
        Notification::fake();
    }

    private function loginCustomer(User $user, array $extra = []): string
    {
        $this->post('/login', array_replace(['email' => $user->email, 'password' => 'password'], $extra))->assertRedirect('/dashboard');
        $this->assertAuthenticatedAs($user, 'web');

        return session('better_auth_ticket');
    }

    public function test_windows_web_request_globals_do_not_strip_the_worker_system_environment(): void
    {
        if (PHP_OS_FAMILY !== 'Windows') {
            $this->markTestSkipped('Regression for Windows subprocess initialization.');
        }
        $user = User::factory()->create();
        $server = $_SERVER;
        $environment = $_ENV;
        try {
            // Model a web SAPI whose server globals contain only PATH and request context.
            $_SERVER = ['PATH' => getenv('PATH') ?: getenv('Path'), 'REQUEST_METHOD' => 'POST'];
            $_ENV = [];
            $this->post('/login', ['email' => $user->email, 'password' => 'password'])->assertRedirect('/dashboard');
            $this->assertAuthenticatedAs($user, 'web');
        } finally {
            $_SERVER = $server;
            $_ENV = $environment;
        }
    }

    public function test_login_uses_the_sdk_session_and_preserves_the_existing_customer_and_orders(): void
    {
        $user = User::factory()->create();
        $order = Order::factory()->for($user)->create();
        $ticket = $this->loginCustomer($user);
        $this->assertTrue(app(BetterAuthStore::class)->validFor($user, $ticket));
        $database = new PDO('sqlite:'.config('better_auth.database'));
        $query = $database->prepare('SELECT "providerId", "password" FROM "account" WHERE "userId" = ?');
        $query->execute(['rimba-'.$user->id]);
        $credential = $query->fetch(PDO::FETCH_ASSOC);
        $this->assertSame('credential', $credential['providerId']);
        $this->assertTrue(Hash::check('password', $credential['password']));
        $this->assertSame($user->id, $order->fresh()->user_id);
        $this->assertDatabaseCount('users', 1);
    }

    public function test_logins_still_work_when_the_existing_password_uses_a_previous_hash_driver(): void
    {
        config(['hashing.driver' => 'bcrypt']);
        $user = User::factory()->create();
        $previousHash = Hash::driver('argon2id')->make('password');
        DB::table('users')->where('id', $user->id)->update(['password' => $previousHash]);

        $this->post('/login', ['email' => $user->email, 'password' => 'wrong-password'])
            ->assertSessionHasErrors(['email' => 'Email atau kata sandi tidak sesuai.']);
        $this->assertGuest('web');
        $this->assertSame($previousHash, $user->fresh()->password);

        $ticket = $this->loginCustomer($user->fresh());
        $this->assertTrue(Hash::check('password', $user->fresh()->password));
        $this->assertTrue(app(BetterAuthStore::class)->validFor($user->fresh(), $ticket));
    }

    #[TestWith([false])]
    #[TestWith([true])]
    public function test_a_stale_install_marker_does_not_prevent_login_if_the_schema_is_missing(bool $storeExists): void
    {
        $database = storage_path('framework/testing/better-auth/lost-store-'.Str::uuid().'.sqlite');
        config(['better_auth.database' => $database]);
        File::ensureDirectoryExists(dirname($database));
        File::put($database.'.ready', 'better-auth:1.7.27');

        try {
            if ($storeExists) {
                (new PDO('sqlite:'.$database))->exec('CREATE TABLE fixture_metadata (version TEXT)');
            }
            $user = User::factory()->create();
            $ticket = $this->loginCustomer($user);
            $this->assertTrue(app(BetterAuthStore::class)->validFor($user, $ticket));
        } finally {
            File::delete([$database, $database.'-wal', $database.'-shm', $database.'.ready', $database.'.lock']);
        }
    }

    public function test_windows_registration_creates_a_customer_when_request_globals_omit_system_variables(): void
    {
        if (PHP_OS_FAMILY !== 'Windows') {
            $this->markTestSkipped('Regression for Windows subprocess initialization.');
        }
        $server = $_SERVER;
        $environment = $_ENV;
        try {
            $_SERVER = ['PATH' => getenv('PATH') ?: getenv('Path'), 'REQUEST_METHOD' => 'POST'];
            $_ENV = [];
            $this->post('/register', ['name' => 'Customer', 'email' => 'web-signup@example.test', 'password' => 'StrongPassword123', 'password_confirmation' => 'StrongPassword123'])
                ->assertRedirect('/login')->assertSessionHasNoErrors();
            $customer = User::where('email', 'web-signup@example.test')->sole();
            $this->assertFalse($customer->is_admin);
            $this->assertFalse($customer->hasVerifiedEmail());
            $this->assertTrue(Hash::check('StrongPassword123', $customer->password));
            Notification::assertSentTo($customer, VerifyEmail::class);
            $this->assertGuest('web');
            $this->post('/login', ['email' => $customer->email, 'password' => 'StrongPassword123'])->assertRedirect('/dashboard');
            $this->assertAuthenticatedAs($customer, 'web');
        } finally {
            $_SERVER = $server;
            $_ENV = $environment;
        }
    }

    public function test_registration_initializes_credentials_without_a_session_and_login_sets_a_secure_cookie(): void
    {
        $response = $this->post('/register', ['name' => 'Sari', 'email' => 'sari@example.test', 'password' => 'StrongPassword123', 'password_confirmation' => 'StrongPassword123']);
        $response->assertRedirect('/login')->assertCookieMissing(config('better_auth.cookie'));
        $this->assertGuest('web');
        $user = User::sole();
        $this->assertFalse($user->is_admin);
        $this->assertFalse($user->hasVerifiedEmail());
        $database = new PDO('sqlite:'.config('better_auth.database'));
        $query = $database->prepare('SELECT COUNT(*) FROM "session" WHERE "userId" = ?');
        $query->execute(['rimba-'.$user->id]);
        $this->assertSame(0, (int) $query->fetchColumn());
        $response = $this->post('/login', ['email' => $user->email, 'password' => 'StrongPassword123'])->assertRedirect('/dashboard');
        $this->assertAuthenticatedAs($user, 'web');
        $ticket = session('better_auth_ticket');
        $this->assertTrue(app(BetterAuthStore::class)->validFor($user, $ticket));
        $cookie = $response->getCookie(config('better_auth.cookie'), false);
        $this->assertTrue($cookie->isHttpOnly());
        $this->assertSame('lax', $cookie->getSameSite());
        $this->assertNotSame($ticket, $cookie->getValue());
    }

    public function test_forged_tickets_and_tickets_for_another_customer_are_rejected(): void
    {
        $user = User::factory()->create();
        $ticket = $this->loginCustomer($user);
        $store = app(BetterAuthStore::class);
        $this->assertFalse($store->validFor($user, substr($ticket, 0, -4).'AAAA'));
        $this->assertFalse($store->validFor(User::factory()->create(), $ticket));
        config(['better_auth.secret' => str_repeat('rotated-secret-', 4)]);
        $this->assertFalse($store->validFor($user, $ticket));
    }

    public function test_logout_revokes_the_sdk_session_without_ending_an_admin_session(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $this->asAdmin($admin);
        $user = User::factory()->create();
        $ticket = $this->loginCustomer($user);
        $this->post('/logout')->assertRedirect('/')->assertCookieExpired(config('better_auth.cookie'));
        $this->assertGuest('web');
        $this->assertAuthenticatedAs($admin, 'admin');
        $this->assertFalse(app(BetterAuthStore::class)->validFor($user, $ticket));
    }

    public function test_changed_password_invalidates_the_sdk_session_and_dashboard_access(): void
    {
        $user = User::factory()->create();
        $ticket = $this->loginCustomer($user);
        $user->forceFill(['password' => 'ChangedPassword123'])->save();
        $this->assertFalse(app(BetterAuthStore::class)->validFor($user->fresh(), $ticket));
        $this->get('/dashboard')->assertRedirect('/login');
        $this->assertGuest('web');
    }

    public function test_changing_the_password_from_the_account_page_keeps_this_device_and_signs_out_others(): void
    {
        $user = User::factory()->create();
        $otherDevice = $this->loginCustomer($user);
        $this->flushSession();
        Auth::forgetGuards();
        $thisDevice = $this->loginCustomer($user);
        $this->assertNotSame($otherDevice, $thisDevice);

        $this->put(route('account.password'), ['current_password' => 'password', 'password' => 'ChangedPassword123', 'password_confirmation' => 'ChangedPassword123'])
            ->assertRedirect(route('account'))->assertSessionHasNoErrors();

        $this->get('/dashboard')->assertOk();
        $this->assertAuthenticatedAs($user, 'web');
        $this->assertTrue(app(BetterAuthStore::class)->validFor($user->fresh(), $thisDevice));
        $this->assertFalse(app(BetterAuthStore::class)->validFor($user->fresh(), $otherDevice));
    }

    public function test_expired_sdk_session_requires_login_again(): void
    {
        $user = User::factory()->create();
        $ticket = $this->loginCustomer($user, ['remember' => true]);
        $this->travel(31)->days();
        $this->assertFalse(app(BetterAuthStore::class)->validFor($user, $ticket));
        $this->get('/dashboard')->assertRedirect('/login');
        $this->assertGuest('web');
    }

    public function test_a_missing_runtime_never_falls_back_to_the_old_login_or_keeps_a_partial_registration(): void
    {
        config(['better_auth.node' => base_path('missing-auth-runtime.exe')]);
        $user = User::factory()->create();
        $this->post('/login', ['email' => $user->email, 'password' => 'password'])->assertSessionHasErrors('email');
        $this->assertGuest('web');
        $this->post('/register', ['name' => 'Sari', 'email' => 'sari@example.test', 'password' => 'StrongPassword123', 'password_confirmation' => 'StrongPassword123'])->assertRedirect('/login')->assertSessionHasNoErrors();
        $this->assertDatabaseCount('users', 1);
        $this->assertDatabaseMissing('users', ['email' => 'sari@example.test']);
    }

    public function test_the_private_google_bridge_has_no_public_http_endpoint(): void
    {
        $this->postJson('/api/auth/rimba-verified-google', ['userId' => 'rimba-1'])->assertNotFound();
        $this->getJson('/api/auth/rimba-verified-google')->assertNotFound();
    }

    public function test_an_unknown_email_with_a_long_login_password_keeps_the_generic_error(): void
    {
        $this->post('/login', ['email' => 'unknown@example.test', 'password' => str_repeat('x', 4096)])
            ->assertSessionHasErrors(['email' => 'Email atau kata sandi tidak sesuai.']);
        $this->assertGuest('web');
        $this->assertDatabaseCount('users', 0);
    }

    public function test_remember_cookies_restore_a_valid_sdk_session_after_the_browser_session_ends(): void
    {
        $user = User::factory()->create();
        $response = $this->post('/login', ['email' => $user->email, 'password' => 'password', 'remember' => true])->assertRedirect('/dashboard');
        $ticket = session('better_auth_ticket');
        $recallerName = Auth::guard('web')->getRecallerName();
        $recaller = $response->getCookie($recallerName)->getValue();
        session()->invalidate();
        Auth::forgetGuards();

        $this->withCookies([$recallerName => $recaller, config('better_auth.cookie') => $ticket])->get('/katalog')->assertOk();
        $this->assertAuthenticatedAs($user, 'web');
        $this->assertSame($ticket, session('better_auth_ticket'));
        $this->get('/dashboard')->assertOk();
    }

    public function test_a_remember_cookie_cannot_restore_a_revoked_sdk_session_on_a_public_page(): void
    {
        $user = User::factory()->create();
        $response = $this->post('/login', ['email' => $user->email, 'password' => 'password', 'remember' => true])->assertRedirect('/dashboard');
        $recallerName = Auth::guard('web')->getRecallerName();
        $recaller = $response->getCookie($recallerName)->getValue();
        app(BetterAuthStore::class)->revoke(session('better_auth_ticket'));
        session()->invalidate();
        Auth::forgetGuards();

        $this->withCookie($recallerName, $recaller)->get('/katalog')->assertRedirect('/login');
        $this->assertGuest('web');
    }
}
