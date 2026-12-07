package vn.ictu.batchdock.data.api

import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Response
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import vn.ictu.batchdock.BuildConfig
import vn.ictu.batchdock.model.ApiResponse
import vn.ictu.batchdock.model.HealthData
import vn.ictu.batchdock.model.LoginData
import vn.ictu.batchdock.model.LoginRequest
import vn.ictu.batchdock.model.UserProfile
import java.util.concurrent.TimeUnit

interface BatchDockApi {
    @GET("health")
    suspend fun health(): Response<ApiResponse<HealthData>>

    @POST("auth/login")
    suspend fun login(@Body body: LoginRequest): Response<ApiResponse<LoginData>>

    @GET("auth/me")
    suspend fun me(): Response<ApiResponse<UserProfile>>
}

object ApiClient {
    @Volatile
    var bearerToken: String? = null

    fun create(baseUrl: String = BuildConfig.API_BASE_URL): BatchDockApi {
        val normalizedUrl = if (baseUrl.endsWith("/")) baseUrl else "$baseUrl/"
        val logger = HttpLoggingInterceptor().apply {
            level = HttpLoggingInterceptor.Level.BASIC
        }
        val client = OkHttpClient.Builder()
            .connectTimeout(10, TimeUnit.SECONDS)
            .readTimeout(15, TimeUnit.SECONDS)
            .addInterceptor { chain ->
                val reqBuilder = chain.request().newBuilder()
                    .header("Content-Type", "application/json")
                bearerToken?.let { token ->
                    reqBuilder.header("Authorization", "Bearer $token")
                }
                chain.proceed(reqBuilder.build())
            }
            .addInterceptor(logger)
            .build()

        return Retrofit.Builder()
            .baseUrl(normalizedUrl)
            .client(client)
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(BatchDockApi::class.java)
    }
}
